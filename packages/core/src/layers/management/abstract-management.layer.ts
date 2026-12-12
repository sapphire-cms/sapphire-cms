import { Outcome } from 'defectless';
import { UnknownParams, Option } from '../../common';
import {
  AuthorizationError,
  BranchInfo,
  CapabilityReference,
  createPort,
  Credential,
  DocumentReference,
  Framework,
  Id,
  OuterError,
} from '../../kernel';
import {
  AssetUrl,
  Document,
  DocumentContent,
  DocumentInfo,
  DocumentShapingError,
  HydratedContentSchema,
  InvalidDocumentError,
  MediaAsset,
  MediaDocumentContent,
  MissingDocIdError,
  MissingDocumentError,
  UnknownContentTypeError,
  UnsupportedContentTypeError,
  UnsupportedContentVariant,
  UploadedMediaAsset,
} from '../../model';
import { ManagementLayer } from './management.layer';

export abstract class AbstractManagementLayer<Config extends UnknownParams | undefined = undefined>
  implements ManagementLayer<Config>
{
  public abstract readonly framework: Framework;

  public readonly stores = Object.freeze({
    $listContentSchemas: createPort<
      (credential?: Credential) => HydratedContentSchema[],
      AuthorizationError
    >(),

    $getContentSchema: createPort<
      (schemaRef: CapabilityReference, credential?: Credential) => Option<HydratedContentSchema>,
      AuthorizationError
    >(),

    $getStoreContentSchema: createPort<
      (store: Id, credential?: Credential) => Option<HydratedContentSchema>,
      AuthorizationError
    >(),
  });

  public readonly documents = Object.freeze({
    $listDocuments: createPort<
      (store: string, credential?: Credential) => DocumentInfo[],
      UnknownContentTypeError | OuterError | AuthorizationError
    >(),

    $listFromTreePath: createPort<
      (store: string, path: string[], credential?: Credential) => (DocumentInfo | BranchInfo)[],
      UnknownContentTypeError | UnsupportedContentTypeError | OuterError | AuthorizationError
    >(),

    $getDocument: createPort<
      (docRef: DocumentReference, credential?: Credential) => Option<Document>,
      | UnknownContentTypeError
      | MissingDocIdError
      | UnsupportedContentVariant
      | OuterError
      | AuthorizationError
    >(),

    $putDocument: createPort<
      (
        docRef: DocumentReference,
        content: DocumentContent,
        transactionId?: string,
        credential?: Credential,
      ) => Document,
      | UnknownContentTypeError
      | MissingDocIdError
      | UnsupportedContentVariant
      | InvalidDocumentError
      | DocumentShapingError
      | OuterError
      | AuthorizationError
    >(),

    $deleteDocument: createPort<
      (
        docRef: DocumentReference,
        transactionId?: string,
        credential?: Credential,
      ) => Option<Document>,
      | UnknownContentTypeError
      | MissingDocIdError
      | UnsupportedContentVariant
      | OuterError
      | AuthorizationError
    >(),

    $publishDocument: createPort<
      (docRef: DocumentReference, credential?: Credential) => void,
      | UnknownContentTypeError
      | MissingDocIdError
      | UnsupportedContentVariant
      | MissingDocumentError
      | DocumentShapingError
      | OuterError
      | AuthorizationError
    >(),
  });

  public readonly transactions = Object.freeze({
    $startTransaction: createPort<
      (credential?: Credential) => string,
      OuterError | AuthorizationError
    >(),

    $completeTransaction: createPort<
      (transactionId: string, credential?: Credential) => void,
      OuterError | AuthorizationError
    >(),

    $abortTransaction: createPort<
      (transactionId: string, credential?: Credential) => void,
      OuterError | AuthorizationError
    >(),
  });

  public readonly media = Object.freeze({
    $uploadMedia: createPort<
      (mediaAsset: MediaAsset, credential?: Credential) => Document<MediaDocumentContent>,
      OuterError | AuthorizationError
    >(),

    $mediaThumbnail: createPort<
      (path: string[], mediaId: string, credential?: Credential) => UploadedMediaAsset | AssetUrl,
      MissingDocumentError | OuterError | AuthorizationError
    >(),

    $deleteMedia: createPort<
      (
        path: string[],
        mediaId: string,
        credential?: Credential,
      ) => Option<Document<MediaDocumentContent>>,
      OuterError | AuthorizationError
    >(),
  });

  public abstract afterPortsBound(): Outcome<void, never>;
}
