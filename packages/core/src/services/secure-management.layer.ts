import { Outcome } from 'defectless';
import { inject, Lifecycle, scoped } from 'tsyringe';
import { Option } from '../common';
import {
  AuthorizationError,
  BranchInfo,
  CapabilityReference,
  Credential,
  DI_TOKENS,
  DocumentReference,
  Framework,
  Id,
  OuterError,
  Port,
} from '../kernel';
import { ManagementLayer } from '../layers';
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
} from '../model';
import { SecurityService } from './security.service';

@scoped(Lifecycle.ContainerScoped)
export class SecureManagementLayer implements ManagementLayer {
  public readonly framework: Framework;

  public readonly stores: {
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

  public readonly documents: {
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

  public readonly transactions: {
    $startTransaction: Port<() => string, OuterError | AuthorizationError>;
    $completeTransaction: Port<(transactionId: string) => void, OuterError | AuthorizationError>;
    $abortTransaction: Port<(transactionId: string) => void, OuterError | AuthorizationError>;
  };

  public readonly media: {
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

  constructor(
    @inject(DI_TOKENS.ManagementLayer) private readonly delegate: ManagementLayer,
    @inject(SecurityService) private readonly securityService: SecurityService,
  ) {
    this.framework = delegate.framework;

    this.stores = Object.freeze({
      $listContentSchemas: this.securityService.authorizingPort(
        delegate.stores.$listContentSchemas,
        'schemas:list',
      ),
      $getContentSchema: this.securityService.authorizingPort(
        delegate.stores.$getContentSchema,
        'schemas:read',
      ),
      $getStoreContentSchema: this.securityService.authorizingPort(
        delegate.stores.$getStoreContentSchema,
        'schemas:read',
      ),
    });

    this.documents = Object.freeze({
      $listDocuments: this.securityService.authorizingPort(
        delegate.documents.$listDocuments,
        'documents:list',
      ),
      $listFromTreePath: this.securityService.authorizingPort(
        delegate.documents.$listFromTreePath,
        'documents:list',
      ),
      $getDocument: this.securityService.authorizingPort(
        delegate.documents.$getDocument,
        'documents:read',
      ),
      $putDocument: this.securityService.authorizingPort(
        delegate.documents.$putDocument,
        'documents:write',
      ),
      $deleteDocument: this.securityService.authorizingPort(
        delegate.documents.$deleteDocument,
        'documents:delete',
      ),
      $publishDocument: this.securityService.authorizingPort(
        delegate.documents.$publishDocument,
        'documents:publish',
      ),
    });

    this.transactions = Object.freeze({
      $startTransaction: this.securityService.authorizingPort(
        delegate.transactions.$startTransaction,
        'documents:write',
      ),
      $completeTransaction: this.securityService.authorizingPort(
        delegate.transactions.$completeTransaction,
        'documents:write',
      ),
      $abortTransaction: this.securityService.authorizingPort(
        delegate.transactions.$abortTransaction,
        'documents:write',
      ),
    });

    this.media = Object.freeze({
      $uploadMedia: this.securityService.authorizingPort(
        delegate.media.$uploadMedia,
        'documents:write',
      ),
      $mediaThumbnail: delegate.media.$mediaThumbnail,
      $deleteMedia: this.securityService.authorizingPort(
        delegate.media.$deleteMedia,
        'documents:delete',
      ),
    });
  }

  public afterPortsBound(): Outcome<void, unknown> {
    return this.delegate.afterPortsBound();
  }
}
