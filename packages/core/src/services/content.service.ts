import { failure, Outcome, Program, program, success } from 'defectless';
import { inject, Lifecycle, scoped } from 'tsyringe';
import { concatErrors, deepClone, matchError, Option, UnknownParams } from '../common';
import {
  AfterInitAware,
  asId,
  BranchInfo,
  DEFAULT_MODULE_NAME,
  DEFAULT_MODULE_REF,
  DeliveryError,
  DI_TOKENS,
  DocumentReference,
  generateId,
  Id,
  PersistenceError,
  RenderError,
  ShaperError,
} from '../kernel';
import { ManagementLayer, PersistenceLayer } from '../layers';
import {
  ContentType,
  ContentValidationResult,
  Document,
  DocumentContent,
  DocumentContentInlined,
  DocumentInfo,
  DocumentShapingError,
  DocumentStatus,
  HydratedContentSchema,
  HydratedFieldSchema,
  InvalidDocumentError,
  MissingDocIdError,
  MissingDocumentError,
  UnknownContentTypeError,
  UnsupportedContentTypeError,
  UnsupportedContentVariant,
} from '../model';
import { CmsContext } from './cms-context';
import { DocumentValidationService } from './document-validation.service';
import { RenderService } from './render.service';
import { SecureManagementLayer } from './secure-management.layer';

@scoped(Lifecycle.ContainerScoped)
export class ContentService implements AfterInitAware {
  private readonly toPublish: Map<string, DocumentReference[]> = new Map();

  public static createDocumentId(schema: HydratedContentSchema, providedDocId?: Id): Id {
    return schema.type === ContentType.SINGLETON
      ? schema.store
      : providedDocId || generateId(schema.store + '-');
  }

  public static resolveVariant(
    contentSchema: HydratedContentSchema,
    variant?: Id,
  ): Outcome<Id, UnsupportedContentVariant> {
    variant ||= contentSchema.variants.default;

    return contentSchema.variants.values.includes(variant)
      ? success(variant)
      : failure(new UnsupportedContentVariant(variant));
  }

  constructor(
    @inject(CmsContext) private readonly cmsContext: CmsContext,
    @inject(DocumentValidationService)
    private readonly documentValidationService: DocumentValidationService,
    @inject(RenderService) private readonly renderService: RenderService,
    @inject(DI_TOKENS.PersistenceLayer)
    private readonly persistenceLayer: PersistenceLayer<UnknownParams>,
    @inject(SecureManagementLayer) private readonly managementLayer: ManagementLayer,
  ) {
    this.managementLayer.stores.$listContentSchemas.accept(() => {
      return success([...cmsContext.publicContentSchemas.values()]);
    });

    this.managementLayer.stores.$getContentSchema.accept((schemaRef) => {
      return success(Option.fromNullable(this.cmsContext.allContentSchemas.get(schemaRef.key)));
    });

    this.managementLayer.stores.$getStoreContentSchema.accept((store) => {
      return success(Option.fromNullable(this.cmsContext.storesContentSchemas.get(store)));
    });

    this.managementLayer.documents.$listDocuments.accept((store) => {
      return this.listDocuments(asId(store));
    });

    this.managementLayer.documents.$listFromTreePath.accept((store, path) => {
      return this.listFromTreePath(asId(store), path.map(asId));
    });

    this.managementLayer.documents.$getDocument.accept((docRef) => {
      return this.getDocument(docRef);
    });

    this.managementLayer.transactions.$startTransaction.accept(() => {
      return this.persistenceLayer
        .startTransaction()
        .tap((transactionId) => this.toPublish.set(transactionId, []));
    });

    this.managementLayer.transactions.$completeTransaction.accept((transactionId: string) => {
      return this.persistenceLayer.completeTransaction(transactionId).through(() => {
        const publishTasks = this.toPublish
          .get(transactionId)!
          .map((docRef) => this.publishDocument(docRef));
        this.toPublish.delete(transactionId);
        return Outcome.all(publishTasks).mapFailure((errors) =>
          concatErrors(errors, PersistenceError),
        );
      });
    });

    this.managementLayer.transactions.$abortTransaction.accept((transactionId: string) => {
      return this.persistenceLayer
        .abortTransaction(transactionId)
        .tap(() => this.toPublish.delete(transactionId));
    });

    this.managementLayer.documents.$putDocument.accept((docRef, content, transactionId) => {
      return this.saveDocument(docRef, content, transactionId);
    });

    this.managementLayer.documents.$deleteDocument.accept((docRef, transactionId) => {
      return this.deleteDocument(docRef, transactionId);
    });

    this.managementLayer.documents.$publishDocument.accept((docRef) => {
      return this.publishDocument(docRef);
    });
  }

  public afterInit(): Outcome<void, PersistenceError> {
    const tasks = Array.from(this.cmsContext.allContentSchemas.values()).map((contentSchema) =>
      this.prepareRepo(contentSchema),
    );

    return Outcome.all(tasks)
      .map(() => {})
      .mapFailure((errors) => concatErrors(errors, PersistenceError));
  }

  public listDocuments(
    store: Id,
  ): Outcome<DocumentInfo[], UnknownContentTypeError | PersistenceError> {
    const contentSchema = this.cmsContext.storesContentSchemas.get(store);
    if (!contentSchema) {
      return failure(new UnknownContentTypeError(store));
    }

    switch (contentSchema.type) {
      case ContentType.SINGLETON:
        return this.persistenceLayer.listSingleton(store);
      case ContentType.COLLECTION:
        return this.persistenceLayer.listAllFromCollection(store);
      case ContentType.TREE:
        return this.persistenceLayer.listAllFromTree(store);
    }

    return success([]);
  }

  public listFromTreePath(
    store: Id,
    path: Id[],
  ): Outcome<
    (DocumentInfo | BranchInfo)[],
    UnknownContentTypeError | UnsupportedContentTypeError | PersistenceError
  > {
    const contentSchema = this.cmsContext.storesContentSchemas.get(store);
    if (!contentSchema) {
      return failure(new UnknownContentTypeError(store));
    }

    if (contentSchema.type != ContentType.TREE) {
      return failure(new UnsupportedContentTypeError(`Store ${store} is not of tree type.`));
    }

    return this.persistenceLayer.listFromTreePath(store, path);
  }

  public getDocument(
    docRef: DocumentReference,
  ): Outcome<
    Option<Document>,
    UnknownContentTypeError | UnsupportedContentVariant | MissingDocIdError | PersistenceError
  > {
    const contentSchema = this.cmsContext.storesContentSchemas.get(docRef.store);
    if (!contentSchema) {
      return failure(new UnknownContentTypeError(docRef.store));
    }

    return this.fetchDocument(contentSchema, docRef);
  }

  public saveDocument(
    docRef: DocumentReference,
    content: DocumentContent,
    transactionId?: string,
  ): Outcome<
    Document,
    | UnknownContentTypeError
    | UnsupportedContentVariant
    | InvalidDocumentError
    | PersistenceError
    | DocumentShapingError
    | ShaperError
    | RenderError
    | DeliveryError
  > {
    const { store, path, docId, variant } = docRef;
    const contentSchema = this.cmsContext.storesContentSchemas.get(store);
    if (!contentSchema) {
      return failure(new UnknownContentTypeError(store));
    }

    const now = new Date().toISOString();

    return program(function* (): Program<
      Document,
      | UnknownContentTypeError
      | UnsupportedContentVariant
      | InvalidDocumentError
      | PersistenceError
      | DocumentShapingError
      | ShaperError
      | RenderError
      | DeliveryError
    > {
      const validationResult: ContentValidationResult = yield this.documentValidationService
        .validateDocumentContent(store, content)
        .flatMap((validationResult) => success(validationResult));

      if (!validationResult.isValid) {
        return failure(new InvalidDocumentError(store, content, validationResult));
      }

      const resolvedVariant: string = yield ContentService.resolveVariant(
        contentSchema,
        variant,
      ).flatMap((val) => success(val));

      const docOption: Option<Document> = yield this.fetchDocument(contentSchema, docRef).recover(
        (error) => {
          return matchError(error, {
            MissingDocIdError: (_) =>
              success(Option.none() as Option<Document>) as Outcome<
                Option<Document>,
                UnsupportedContentVariant | PersistenceError
              >,
            _: (otherError) =>
              failure(otherError as UnsupportedContentVariant | PersistenceError) as Outcome<
                Option<Document>,
                UnsupportedContentVariant | PersistenceError
              >,
          });
        },
      );
      let document: Document;

      if (Option.isSome(docOption)) {
        document = docOption.value;
        document.content = content;
        document.lastModifiedAt = now;
      } else {
        document = {
          id: ContentService.createDocumentId(contentSchema, docId),
          store,
          path,
          type: contentSchema.type,
          variant: resolvedVariant,
          status: DocumentStatus.DRAFT,
          createdAt: now,
          lastModifiedAt: now,
          createdBy: '', // to be redefined in persistence layer
          content,
        };
      }

      const persistedDocument = yield this.persistDocument(contentSchema, document, transactionId);

      if (persistedDocument.status === DocumentStatus.PUBLISHED) {
        if (transactionId) {
          this.toPublish.get(transactionId)!.push(docRef);
        } else {
          yield this._publishDocument(
            docRef,
            persistedDocument,
            contentSchema,
            transactionId,
          ).mapFailure((err) => {
            return err instanceof MissingDocumentError
              ? new DeliveryError('Unexpected error', err)
              : err;
          });
        }
      }

      return success(persistedDocument);
    }, this);
  }

  public deleteDocument(
    docRef: DocumentReference,
    transactionId?: string,
  ): Outcome<
    Option<Document>,
    UnknownContentTypeError | MissingDocIdError | UnsupportedContentVariant | PersistenceError
  > {
    const { store, path, docId, variant } = docRef;
    const contentSchema = this.cmsContext.storesContentSchemas.get(store);
    if (!contentSchema) {
      return failure(new UnknownContentTypeError(store));
    }

    return program(function* (): Program<
      Option<Document>,
      UnknownContentTypeError | MissingDocIdError | UnsupportedContentVariant | PersistenceError
    > {
      const deletedDocument: Option<Document> = yield ContentService.resolveVariant(
        contentSchema,
        variant,
      ).flatMap((variant) => {
        switch (contentSchema.type) {
          case ContentType.SINGLETON:
            return this.persistenceLayer.deleteSingleton(store, variant, transactionId);
          case ContentType.COLLECTION:
            return docId
              ? this.persistenceLayer.deleteFromCollection(store, docId, variant, transactionId)
              : failure(new MissingDocIdError(ContentType.COLLECTION, store));
          case ContentType.TREE:
            return docId
              ? this.persistenceLayer.deleteFromTree(store, path, docId, variant, transactionId)
              : failure(new MissingDocIdError(ContentType.TREE, store));
        }
      });

      if (Option.isSome(deletedDocument)) {
        const doc = deletedDocument.value;

        for (const fieldSchema of contentSchema.fields) {
          if (
            fieldSchema.type.ref.is(DEFAULT_MODULE_NAME, 'group') &&
            doc.content[fieldSchema.name]
          ) {
            const groupDocRefs = fieldSchema.isList
              ? (doc.content[fieldSchema.name] as string[])
              : [doc.content[fieldSchema.name] as string];

            for (const groupDocRef of groupDocRefs) {
              const docRef = yield DocumentReference.parse(groupDocRef).mapFailure(
                (parsingError) => new PersistenceError(parsingError.message, parsingError),
              );

              yield this.deleteDocument(docRef, transactionId);
            }
          }
        }
      }

      return deletedDocument;
    }, this);
  }

  public publishDocument(
    docRef: DocumentReference,
  ): Outcome<
    void,
    | UnknownContentTypeError
    | UnsupportedContentVariant
    | MissingDocIdError
    | MissingDocumentError
    | PersistenceError
    | DocumentShapingError
    | ShaperError
    | RenderError
    | DeliveryError
  > {
    const contentSchema = this.cmsContext.publicContentSchemas.get(
      DEFAULT_MODULE_REF.withCapability(docRef.store).key,
    );
    if (!contentSchema) {
      return failure(new UnknownContentTypeError(docRef.store));
    }

    return program(function* (): Program<
      void,
      | UnknownContentTypeError
      | UnsupportedContentVariant
      | MissingDocIdError
      | MissingDocumentError
      | PersistenceError
      | DocumentShapingError
      | ShaperError
      | RenderError
      | DeliveryError
    > {
      const optionalDoc: Option<Document> = yield this.fetchDocument(contentSchema, docRef);

      if (Option.isNone(optionalDoc)) {
        return success();
      }

      const document = optionalDoc.value;
      return this._publishDocument(docRef, document, contentSchema);
    }, this);
  }

  private fetchDocument(
    contentSchema: HydratedContentSchema,
    docRef: DocumentReference,
  ): Outcome<Option<Document>, UnsupportedContentVariant | MissingDocIdError | PersistenceError> {
    const { store, path, docId, variant } = docRef;

    return ContentService.resolveVariant(contentSchema, variant).flatMap((resolvedVariant) => {
      switch (contentSchema.type) {
        case ContentType.SINGLETON:
          return this.persistenceLayer.getSingleton(store, resolvedVariant);
        case ContentType.COLLECTION:
          return docId
            ? this.persistenceLayer.getFromCollection(store, docId, resolvedVariant)
            : failure(new MissingDocIdError(ContentType.COLLECTION, store));
        case ContentType.TREE:
          return docId
            ? this.persistenceLayer.getFromTree(store, path, docId, resolvedVariant)
            : failure(new MissingDocIdError(ContentType.TREE, store));
        default:
          return success(Option.none());
      }
    });
  }

  private persistDocument(
    contentSchema: HydratedContentSchema,
    document: Document,
    transactionId?: string,
  ): Outcome<Document, PersistenceError> {
    switch (contentSchema?.type) {
      case ContentType.SINGLETON:
        return this.persistenceLayer.putSingleton(
          document.store,
          document.variant,
          document,
          transactionId,
        );
      case ContentType.COLLECTION:
        return this.persistenceLayer.putToCollection(
          document.store,
          document.id,
          document.variant,
          document,
          transactionId,
        );
      case ContentType.TREE:
        return this.persistenceLayer.putToTree(
          document.store,
          document.path,
          document.id,
          document.variant,
          document,
          transactionId,
        );
    }
  }

  private _publishDocument(
    docRef: DocumentReference,
    document: Document,
    contentSchema: HydratedContentSchema,
    transactionId?: string,
  ): Outcome<
    void,
    | MissingDocumentError
    | PersistenceError
    | DocumentShapingError
    | ShaperError
    | RenderError
    | DeliveryError
  > {
    return program(function* (): Program<
      void,
      | MissingDocumentError
      | PersistenceError
      | DocumentShapingError
      | ShaperError
      | RenderError
      | DeliveryError
    > {
      const inlinedDoc: Document<DocumentContentInlined> = yield this.inlineFieldGroups(
        document,
        contentSchema,
      );

      yield this.renderService.renderDocument(
        inlinedDoc,
        contentSchema,
        docRef.variant === contentSchema.variants.default,
      );

      if (document.status === DocumentStatus.DRAFT) {
        document.status = DocumentStatus.PUBLISHED;
        yield this.persistDocument(contentSchema, document, transactionId);
      }
    }, this);
  }

  private inlineFieldGroups(
    doc: Document,
    schema: HydratedContentSchema | HydratedFieldSchema,
  ): Outcome<Document<DocumentContentInlined>, MissingDocumentError | PersistenceError> {
    const inlinedDoc: Document<DocumentContentInlined> = deepClone(doc);

    return program(function* (): Program<
      Document<DocumentContentInlined>,
      MissingDocumentError | PersistenceError
    > {
      for (const fieldSchema of schema.fields) {
        if (
          fieldSchema.type.ref.is(DEFAULT_MODULE_NAME, 'group') &&
          doc.content[fieldSchema.name]
        ) {
          const groupDocRefs = fieldSchema.isList
            ? (doc.content[fieldSchema.name] as string[])
            : [doc.content[fieldSchema.name] as string];

          const groupDocsContent: DocumentContentInlined[] = [];

          for (const groupDocRef of groupDocRefs) {
            const ref = yield DocumentReference.parse(groupDocRef).mapFailure(
              (parsingError) => new PersistenceError(parsingError.message, parsingError),
            );
            const groupFieldDoc: Option<Document> = yield this.persistenceLayer.getFromCollection(
              ref.store,
              ref.docId!,
              ref.variant!,
            );

            if (Option.isNone(groupFieldDoc)) {
              return failure(new MissingDocumentError(ref));
            }

            const inlinedFieldGroupDoc: Document<DocumentContentInlined> =
              yield this.inlineFieldGroups(groupFieldDoc.value, fieldSchema);
            groupDocsContent.push(inlinedFieldGroupDoc.content);
          }

          if (fieldSchema.isList) {
            inlinedDoc.content[fieldSchema.name] = groupDocsContent;
          } else {
            inlinedDoc.content[fieldSchema.name] = groupDocsContent[0];
          }
        }
      }

      return inlinedDoc;
    }, this);
  }

  private prepareRepo(contentSchema: HydratedContentSchema): Outcome<void, PersistenceError> {
    switch (contentSchema.type) {
      case ContentType.SINGLETON:
        return this.persistenceLayer.prepareSingletonRepo(contentSchema);
      case ContentType.COLLECTION:
        return this.persistenceLayer.prepareCollectionRepo(contentSchema);
      case ContentType.TREE:
        return this.persistenceLayer.prepareTreeRepo(contentSchema);
    }
  }
}
