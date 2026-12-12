import { Option, UnknownParams } from '../../common';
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
  stores: {
    $listContentSchemas: Port<
      (credential?: Credential) => HydratedContentSchema[],
      AuthorizationError
    >;
    $getContentSchema: Port<
      (schemaRef: CapabilityReference, credential?: Credential) => Option<HydratedContentSchema>,
      AuthorizationError
    >;
    $getStoreContentSchema: Port<
      (store: Id, credential?: Credential) => Option<HydratedContentSchema>,
      AuthorizationError
    >;
  };

  documents: {
    $listDocuments: Port<
      (store: string, credential?: Credential) => DocumentInfo[],
      UnknownContentTypeError | OuterError | AuthorizationError
    >;
    $listFromTreePath: Port<
      (store: string, path: string[], credential?: Credential) => (DocumentInfo | BranchInfo)[],
      UnknownContentTypeError | UnsupportedContentTypeError | OuterError | AuthorizationError
    >;
    $getDocument: Port<
      (docRef: DocumentReference, credential?: Credential) => Option<Document>,
      | UnknownContentTypeError
      | MissingDocIdError
      | UnsupportedContentVariant
      | OuterError
      | AuthorizationError
    >;
    $putDocument: Port<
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
    $deleteDocument: Port<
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
    $publishDocument: Port<
      (docRef: DocumentReference, credential?: Credential) => void,
      | UnknownContentTypeError
      | MissingDocIdError
      | UnsupportedContentVariant
      | MissingDocumentError
      | DocumentShapingError
      | OuterError
      | AuthorizationError
    >;
  };

  transactions: {
    $startTransaction: Port<() => string, OuterError | AuthorizationError>;
    $completeTransaction: Port<(transactionId: string) => void, OuterError | AuthorizationError>;
    $abortTransaction: Port<(transactionId: string) => void, OuterError | AuthorizationError>;
  };

  media: {
    $uploadMedia: Port<
      (mediaAsset: MediaAsset, credential?: Credential) => Document<MediaDocumentContent>,
      OuterError | AuthorizationError
    >;
    $mediaThumbnail: Port<
      (path: string[], mediaId: string, credential?: Credential) => UploadedMediaAsset | AssetUrl,
      MissingDocumentError | OuterError | AuthorizationError
    >;
    $deleteMedia: Port<
      (
        path: string[],
        mediaId: string,
        credential?: Credential,
      ) => Option<Document<MediaDocumentContent>>,
      OuterError | AuthorizationError
    >;
  };
}
