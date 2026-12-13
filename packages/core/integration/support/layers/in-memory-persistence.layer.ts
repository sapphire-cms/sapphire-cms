import {
  asId,
  BranchInfo,
  ContentType,
  createSlug,
  Document,
  DocumentInfo,
  DocumentReference,
  DocumentReferenceKey,
  generateId,
  HydratedContentSchema,
  Id,
  Option,
  PersistenceError,
  PersistenceLayer,
  Slug,
} from '../../../src';
import { failure, Outcome, success } from 'defectless';

class InMemoryStore {
  docs = new Map<Slug, Document>();

  constructor(readonly type: ContentType) {}
}

type TransactionItem = {
  op: 'put' | 'delete';
  docRef: DocumentReference;
  doc?: Document;
};

export class InMemoryPersistenceLayer implements PersistenceLayer {
  public readonly stores = new Map<Id, InMemoryStore>();
  public readonly transactions = new Map<string, TransactionItem[]>();

  public prepareSingletonRepo(schema: HydratedContentSchema): Outcome<void, PersistenceError> {
    if (schema.type != ContentType.SINGLETON) {
      return failure(
        new PersistenceError(`Provided content schema ${schema.ref.key} is not of type SINGLETON`),
      );
    }

    this.stores.set(schema.store, new InMemoryStore(schema.type));
    return success();
  }

  public prepareCollectionRepo(schema: HydratedContentSchema): Outcome<void, PersistenceError> {
    if (schema.type != ContentType.COLLECTION) {
      return failure(
        new PersistenceError(`Provided content schema ${schema.ref.key} is not of type COLLECTION`),
      );
    }

    this.stores.set(schema.store, new InMemoryStore(schema.type));
    return success();
  }

  public prepareTreeRepo(schema: HydratedContentSchema): Outcome<void, PersistenceError> {
    if (schema.type != ContentType.TREE) {
      return failure(
        new PersistenceError(`Provided content schema ${schema.ref.key} is not of type TREE`),
      );
    }

    this.stores.set(schema.store, new InMemoryStore(schema.type));
    return success();
  }

  public listSingleton(documentId: string): Outcome<DocumentInfo[], PersistenceError> {
    const store = this.stores.get(asId(documentId));
    if (!store) {
      return failure(new PersistenceError(`Store ${documentId} doesn't exist.`));
    }

    const variants = [...store.docs.values().map((doc) => doc.variant)];
    return success([
      {
        store: documentId,
        path: [],
        variants,
      },
    ]);
  }

  public listAllFromCollection(collectionName: string): Outcome<DocumentInfo[], PersistenceError> {
    const store = this.stores.get(asId(collectionName));
    if (!store) {
      return failure(new PersistenceError(`Store ${collectionName} doesn't exist.`));
    }

    const info = new Map<DocumentReferenceKey, DocumentInfo>();

    for (const doc of store.docs.values()) {
      const docRef = new DocumentReference(doc.store, doc.path, doc.id);
      let docInfo: DocumentInfo | undefined = info.get(docRef.key);

      if (docInfo) {
        docInfo.variants.push(doc.variant);
      } else {
        docInfo = {
          store: doc.store,
          path: doc.path,
          docId: doc.id,
          variants: [doc.variant],
        };
      }

      info.set(docRef.key, docInfo);
    }

    return success([...info.values()]);
  }

  public listAllFromTree(treeName: string): Outcome<DocumentInfo[], PersistenceError> {
    const store = this.stores.get(asId(treeName));
    if (!store) {
      return failure(new PersistenceError(`Store ${treeName} doesn't exist.`));
    }

    const info = new Map<DocumentReferenceKey, DocumentInfo>();

    for (const doc of store.docs.values()) {
      const docRef = new DocumentReference(doc.store, doc.path, doc.id);
      let docInfo: DocumentInfo | undefined = info.get(docRef.key);

      if (docInfo) {
        docInfo.variants.push(doc.variant);
      } else {
        docInfo = {
          store: doc.store,
          path: doc.path,
          docId: doc.id,
          variants: [doc.variant],
        };
      }

      info.set(docRef.key, docInfo);
    }

    return success([...info.values()]);
  }

  public listFromTreePath(
    treeName: string,
    path: string[],
  ): Outcome<(BranchInfo | DocumentInfo)[], PersistenceError> {
    const store = this.stores.get(asId(treeName));
    if (!store) {
      return failure(new PersistenceError(`Store ${treeName} doesn't exist.`));
    }

    const slug = createSlug(asId(treeName), ...path.map(asId));

    const docs = new Map<DocumentReferenceKey, DocumentInfo>();
    const branches = new Set<string>();

    const paths = store.docs.keys().filter((key) => key.startsWith(slug));

    for (const storePath of paths) {
      const remaining = storePath.slice(slug.length + 1);
      const tokens = remaining.split('/');

      if (tokens.length > 2) {
        // This is branch
        branches.add(tokens[0]);
      } else {
        // This is document (docId + variant)
        const doc = store.docs.get(storePath)!;

        const docRef = new DocumentReference(doc.store, doc.path, doc.id);
        let docInfo: DocumentInfo | undefined = docs.get(docRef.key);

        if (docInfo) {
          docInfo.variants.push(doc.variant);
        } else {
          docInfo = {
            store: doc.store,
            path: doc.path,
            docId: doc.id,
            variants: [doc.variant],
          };
        }

        docs.set(docRef.key, docInfo);
      }
    }

    const result: (BranchInfo | DocumentInfo)[] = [];

    for (const branch of branches) {
      result.push({
        store: treeName,
        path,
        branchId: branch,
      });
    }

    result.push(...docs.values());

    return success(result);
  }

  public getSingleton(
    documentId: string,
    variant: string,
  ): Outcome<Option<Document>, PersistenceError> {
    const store = this.stores.get(asId(documentId));
    if (!store) {
      return failure(new PersistenceError(`Store ${documentId} doesn't exist.`));
    }

    const docRef = new DocumentReference(asId(documentId), [], undefined, variant);
    const doc = store.docs.get(docRef.slug);

    return success(Option.fromNullable(doc));
  }

  public getFromCollection(
    collectionName: string,
    documentId: string,
    variant: string,
  ): Outcome<Option<Document>, PersistenceError> {
    const store = this.stores.get(asId(collectionName));
    if (!store) {
      return failure(new PersistenceError(`Store ${collectionName} doesn't exist.`));
    }

    const docRef = new DocumentReference(asId(collectionName), [], asId(documentId), variant);
    const doc = store.docs.get(docRef.slug);

    return success(Option.fromNullable(doc));
  }

  public getFromTree(
    treeName: string,
    path: string[],
    documentId: string,
    variant: string,
  ): Outcome<Option<Document>, PersistenceError> {
    const store = this.stores.get(asId(treeName));
    if (!store) {
      return failure(new PersistenceError(`Store ${treeName} doesn't exist.`));
    }

    const docRef = new DocumentReference(asId(treeName), path.map(asId), asId(documentId), variant);
    const doc = store.docs.get(docRef.slug);

    return success(Option.fromNullable(doc));
  }

  public startTransaction(): Outcome<string, PersistenceError> {
    const transactionId = generateId('transaction-');
    this.transactions.set(transactionId, []);
    return success(transactionId);
  }

  public completeTransaction(transactionId: string): Outcome<void, PersistenceError> {
    const transaction = this.transactions.get(transactionId);
    if (!transaction) {
      return failure(new PersistenceError(`Transaction ${transactionId} doesn't exist.`));
    }

    for (const item of transaction) {
      switch (item.op) {
        case 'put':
          this.stores.get(item.docRef.store)!.docs.set(item.docRef.slug, item.doc!);
          break;
        case 'delete':
          this.stores.get(item.docRef.store)!.docs.delete(item.docRef.slug);
          break;
      }
    }

    this.transactions.delete(transactionId);
    return success();
  }

  public abortTransaction(transactionId: string): Outcome<void, PersistenceError> {
    const transaction = this.transactions.get(transactionId);
    if (!transaction) {
      return failure(new PersistenceError(`Transaction ${transactionId} doesn't exist.`));
    }

    this.transactions.delete(transactionId);
    return success();
  }

  public putSingleton(
    documentId: string,
    variant: string,
    document: Document,
    transactionId?: string,
  ): Outcome<Document, PersistenceError> {
    const store = this.stores.get(asId(documentId));
    if (!store) {
      return failure(new PersistenceError(`Store ${documentId} doesn't exist.`));
    }

    document.createdBy = 'test';

    const docRef = new DocumentReference(asId(documentId), [], undefined, variant);

    if (transactionId) {
      const transaction = this.transactions.get(transactionId);
      if (!transaction) {
        return failure(new PersistenceError(`Transaction ${transactionId} doesn't exist.`));
      }

      transaction.push({
        op: 'put',
        docRef,
        doc: document,
      });
    } else {
      store.docs.set(docRef.slug, document);
    }

    return success(document);
  }

  public putToCollection(
    collectionName: string,
    documentId: string,
    variant: string,
    document: Document,
    transactionId?: string,
  ): Outcome<Document, PersistenceError> {
    const store = this.stores.get(asId(collectionName));
    if (!store) {
      return failure(new PersistenceError(`Store ${collectionName} doesn't exist.`));
    }

    document.createdBy = 'test';

    const docRef = new DocumentReference(asId(collectionName), [], asId(documentId), variant);

    if (transactionId) {
      const transaction = this.transactions.get(transactionId);
      if (!transaction) {
        return failure(new PersistenceError(`Transaction ${transactionId} doesn't exist.`));
      }

      transaction.push({
        op: 'put',
        docRef,
        doc: document,
      });
    } else {
      store.docs.set(docRef.slug, document);
    }

    return success(document);
  }

  public putToTree(
    treeName: string,
    path: string[],
    documentId: string,
    variant: string,
    document: Document,
    transactionId?: string,
  ): Outcome<Document, PersistenceError> {
    const store = this.stores.get(asId(treeName));
    if (!store) {
      return failure(new PersistenceError(`Store ${treeName} doesn't exist.`));
    }

    document.createdBy = 'test';

    const docRef = new DocumentReference(asId(treeName), path.map(asId), asId(documentId), variant);

    if (transactionId) {
      const transaction = this.transactions.get(transactionId);
      if (!transaction) {
        return failure(new PersistenceError(`Transaction ${transactionId} doesn't exist.`));
      }

      transaction.push({
        op: 'put',
        docRef,
        doc: document,
      });
    } else {
      store.docs.set(docRef.slug, document);
    }

    return success(document);
  }

  public deleteSingleton(
    documentId: string,
    variant: string,
    transactionId?: string,
  ): Outcome<Option<Document>, PersistenceError> {
    const store = this.stores.get(asId(documentId));
    if (!store) {
      return failure(new PersistenceError(`Store ${documentId} doesn't exist.`));
    }

    const docRef = new DocumentReference(asId(documentId), [], undefined, variant);
    const document = store.docs.get(docRef.slug);

    if (transactionId) {
      const transaction = this.transactions.get(transactionId);
      if (!transaction) {
        return failure(new PersistenceError(`Transaction ${transactionId} doesn't exist.`));
      }

      transaction.push({
        op: 'delete',
        docRef,
      });
    } else {
      store.docs.delete(docRef.slug);
    }

    return success(Option.fromNullable(document));
  }

  public deleteFromCollection(
    collectionName: string,
    documentId: string,
    variant: string,
    transactionId?: string,
  ): Outcome<Option<Document>, PersistenceError> {
    const store = this.stores.get(asId(collectionName));
    if (!store) {
      return failure(new PersistenceError(`Store ${collectionName} doesn't exist.`));
    }

    const docRef = new DocumentReference(asId(collectionName), [], asId(documentId), variant);
    const document = store.docs.get(docRef.slug);

    if (transactionId) {
      const transaction = this.transactions.get(transactionId);
      if (!transaction) {
        return failure(new PersistenceError(`Transaction ${transactionId} doesn't exist.`));
      }

      transaction.push({
        op: 'delete',
        docRef,
      });
    } else {
      store.docs.delete(docRef.slug);
    }

    return success(Option.fromNullable(document));
  }

  public deleteFromTree(
    treeName: string,
    path: string[],
    documentId: string,
    variant: string,
    transactionId?: string,
  ): Outcome<Option<Document>, PersistenceError> {
    const store = this.stores.get(asId(treeName));
    if (!store) {
      return failure(new PersistenceError(`Store ${treeName} doesn't exist.`));
    }

    const docRef = new DocumentReference(asId(treeName), path.map(asId), asId(documentId), variant);
    const document = store.docs.get(docRef.slug);

    if (transactionId) {
      const transaction = this.transactions.get(transactionId);
      if (!transaction) {
        return failure(new PersistenceError(`Transaction ${transactionId} doesn't exist.`));
      }

      transaction.push({
        op: 'delete',
        docRef,
      });
    } else {
      store.docs.delete(docRef.slug);
    }

    return success(Option.fromNullable(document));
  }

  public get storeSet(): Set<Id> {
    return new Set(this.stores.keys());
  }
}
