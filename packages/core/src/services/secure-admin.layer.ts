import { Outcome } from 'defectless';
import { inject, Lifecycle, scoped } from 'tsyringe';
import {
  AuthorizationError,
  Credential,
  DI_TOKENS,
  Framework,
  OuterError,
  Port,
  TaskState,
} from '../kernel';
import { AdminLayer, DocsCopyMetadata, PublicInfo } from '../layers';
import { SecurityService } from './security.service';

@scoped(Lifecycle.ContainerScoped)
export class SecureAdminLayer implements AdminLayer {
  public readonly framework: Framework;

  public readonly $publicInfo: Port<() => PublicInfo>;
  public readonly $halt: Port<(credential?: Credential) => void, AuthorizationError>;

  public readonly packages: {
    $installPackages: Port<
      (packageNames: string[], credential?: Credential) => void,
      OuterError | AuthorizationError
    >;
    $removePackages: Port<
      (packageNames: string[], credential?: Credential) => void,
      OuterError | AuthorizationError
    >;
  };

  public readonly tasks: {
    $startBackupTask: Port<
      (credential?: Credential) => TaskState<DocsCopyMetadata>,
      OuterError | AuthorizationError
    >;
    $startRestoreTask: Port<
      (credential?: Credential) => TaskState<DocsCopyMetadata>,
      OuterError | AuthorizationError
    >;
    $taskStatus: Port<
      (taskId: string, credential?: Credential) => TaskState<DocsCopyMetadata>,
      OuterError | AuthorizationError
    >;
    $abortTask: Port<
      (taskId: string, credential?: Credential) => TaskState<DocsCopyMetadata>,
      OuterError | AuthorizationError
    >;
  };

  constructor(
    @inject(DI_TOKENS.AdminLayer) private readonly delegate: AdminLayer,
    @inject(SecurityService) private readonly securityService: SecurityService,
  ) {
    this.framework = delegate.framework;

    // Unsecured public into port
    this.$publicInfo = delegate.$publicInfo;
    this.$halt = this.securityService.authorizingPort(delegate.$halt, 'cms:halt');

    this.packages = Object.freeze({
      $installPackages: this.securityService.authorizingPort(
        delegate.packages.$installPackages,
        'cms:install_packages',
      ),
      $removePackages: this.securityService.authorizingPort(
        delegate.packages.$removePackages,
        'cms:remove_packages',
      ),
    });

    this.tasks = Object.freeze({
      $startBackupTask: this.securityService.authorizingPort(
        delegate.tasks.$startBackupTask,
        'cms:exec_tasks',
      ),
      $startRestoreTask: this.securityService.authorizingPort(
        delegate.tasks.$startRestoreTask,
        'cms:exec_tasks',
      ),
      $taskStatus: this.securityService.authorizingPort(
        delegate.tasks.$taskStatus,
        'cms:exec_tasks',
      ),
      $abortTask: this.securityService.authorizingPort(delegate.tasks.$abortTask, 'cms:exec_tasks'),
    });
  }

  public afterPortsBound(): Outcome<void, unknown> {
    return this.delegate.afterPortsBound();
  }
}
