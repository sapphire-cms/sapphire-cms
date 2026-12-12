import { Outcome } from 'defectless';
import { UnknownParams } from '../../common';
import {
  AuthorizationError,
  createPort,
  Credential,
  Framework,
  OuterError,
  TaskState,
} from '../../kernel';
import { AdminLayer, DocsCopyMetadata } from './admin.layer';
import { PublicInfo } from './admin.types';

export abstract class AbstractAdminLayer<Config extends UnknownParams | undefined = undefined>
  implements AdminLayer<Config>
{
  public abstract readonly framework: Framework;

  public readonly $publicInfo = createPort<() => PublicInfo>();
  public readonly $halt = createPort<(credential?: Credential) => void, AuthorizationError>();

  public readonly packages = Object.freeze({
    $installPackages: createPort<
      (packageNames: string[], credential?: Credential) => void,
      OuterError | AuthorizationError
    >(),
    $removePackages: createPort<
      (packageNames: string[], credential?: Credential) => void,
      OuterError | AuthorizationError
    >(),
  });

  public readonly tasks = Object.freeze({
    $startBackupTask: createPort<
      (credential?: Credential) => TaskState<DocsCopyMetadata>,
      OuterError | AuthorizationError
    >(),
    $startRestoreTask: createPort<
      (credential?: Credential) => TaskState<DocsCopyMetadata>,
      OuterError | AuthorizationError
    >(),
    $taskStatus: createPort<
      (taskId: string, credential?: Credential) => TaskState<DocsCopyMetadata>,
      OuterError | AuthorizationError
    >(),
    $abortTask: createPort<
      (taskId: string, credential?: Credential) => TaskState<DocsCopyMetadata>,
      OuterError | AuthorizationError
    >(),
  });

  public abstract afterPortsBound(): Outcome<void, never>;
}
