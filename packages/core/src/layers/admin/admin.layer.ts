import { UnknownParams } from '../../common';
import {
  AfterPortsBoundAware,
  AuthorizationError,
  HttpLayer,
  Layer,
  OuterError,
  Port,
  Credential,
  TaskState,
} from '../../kernel';
import { PublicInfo } from './admin.types';

export interface DocsCopyMetadata {
  totalDocsCount: number;
  copiedDocsCount: number;
  currentStep: string;
}

export interface AdminLayer<Config extends UnknownParams | undefined = undefined>
  extends Layer<Config>,
    HttpLayer,
    AfterPortsBoundAware {
  $publicInfo: Port<() => PublicInfo>;
  $halt: Port<(credential?: Credential) => void, AuthorizationError>;

  packages: {
    $installPackages: Port<
      (packageNames: string[], credential?: Credential) => void,
      OuterError | AuthorizationError
    >;
    $removePackages: Port<
      (packageNames: string[], credential?: Credential) => void,
      OuterError | AuthorizationError
    >;
  };

  tasks: {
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
}
