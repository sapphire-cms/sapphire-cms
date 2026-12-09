import { UnknownParams, Option } from '../../common';
import {
  AfterPortsBoundAware,
  AuthorizationError,
  BranchInfo,
  CapabilityReference,
  Credential,
  DocumentReference,
  HttpLayer,
  Id,
  Layer,
  OuterError,
  Port,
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

// TODO: management layer should manipulate store schemas, content schemas should be handled by admin layer
export interface ManagementLayer<Config extends UnknownParams | undefined = undefined>
  extends Layer<Config>,
    HttpLayer,
    AfterPortsBoundAware {
  // TODO: rename all ports to follow convention $listContentSchemas
  listContentSchemasPort: Port<
    (credential?: Credential) => HydratedContentSchema[],
    AuthorizationError
  >;
  getContentSchemaPort: Port<
    (schemaRef: CapabilityReference, credential?: Credential) => Option<HydratedContentSchema>,
    AuthorizationError
  >;
  getStoreContentSchemaPort: Port<
    (store: Id, credential?: Credential) => Option<HydratedContentSchema>,
    AuthorizationError
  >;

  listDocumentsPort: Port<
    (store: string, credential?: Credential) => DocumentInfo[],
    UnknownContentTypeError | OuterError | AuthorizationError
  >;
  listFromTreePath: Port<
    (store: string, path: string[], credential?: Credential) => (DocumentInfo | BranchInfo)[],
    UnknownContentTypeError | UnsupportedContentTypeError | OuterError | AuthorizationError
  >;
  getDocumentPort: Port<
    (docRef: DocumentReference, credential?: Credential) => Option<Document>,
    | UnknownContentTypeError
    | MissingDocIdError
    | UnsupportedContentVariant
    | OuterError
    | AuthorizationError
  >;

  startTransactionPort: Port<() => string, OuterError | AuthorizationError>;
  completeTransactionPort: Port<(transactionId: string) => void, OuterError | AuthorizationError>;
  abortTransactionPort: Port<(transactionId: string) => void, OuterError | AuthorizationError>;

  putDocumentPort: Port<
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
  >;
  deleteDocumentPort: Port<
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
  >;
  publishDocumentPort: Port<
    (docRef: DocumentReference, credential?: Credential) => void,
    | UnknownContentTypeError
    | MissingDocIdError
    | UnsupportedContentVariant
    | MissingDocumentError
    | DocumentShapingError
    | OuterError
    | AuthorizationError
  >;

  uploadMediaPort: Port<
    (mediaAsset: MediaAsset, credential?: Credential) => Document<MediaDocumentContent>,
    OuterError | AuthorizationError
  >;
  mediaThumbnailPort: Port<
    (path: string[], mediaId: string, credential?: Credential) => UploadedMediaAsset | AssetUrl,
    MissingDocumentError | OuterError | AuthorizationError
  >;
  deleteMediaPort: Port<
    (
      path: string[],
      mediaId: string,
      credential?: Credential,
    ) => Option<Document<MediaDocumentContent>>,
    OuterError | AuthorizationError
  >;
}
