import { beforeEach, describe, expect, test } from 'vitest';
import { expectSuccess, TestCMS } from './support';
import { authorContentSchema } from './fixtures/schemas';
import { documentRef, id, Option } from '../src';
import {
  spongeBobAuthor,
  spongeBobSocialReddit,
  spongeBobSocialX,
} from './fixtures/documents/author';

describe('Document management', () => {
  let cms: TestCMS;

  beforeEach(async () => {
    cms = await TestCMS.create([authorContentSchema]);
    return cms.run();
  });

  test('Should have initiated stores for authors and their socials', () => {
    expect([...cms.persistence.storeSet]).toEqual(
      expect.arrayContaining(['author', 'author__social-links']),
    );
  });

  describe('Before any document persisted', () => {
    test('Should have empty stores for authors and their socials', () => {
      expect(cms.persistence.stores.get(id`author`)?.docs.size).toBe(0);
      expect(cms.persistence.stores.get(id`author__social-links`)?.docs.size).toBe(0);
    });

    test('List documents should return empty list', async () => {
      await expectSuccess(cms.management.documents.$listDocuments('author'), []);
      await expectSuccess(cms.management.documents.$listDocuments('author__social-links'), []);
    });

    test('Get document should return empty Option', async () => {
      const docRef = documentRef(spongeBobAuthor);
      await expectSuccess(cms.management.documents.$getDocument(docRef), Option.none());
    });
  });

  describe('After putting the document', () => {
    beforeEach(async () => {
      // Persist author document
      await expectSuccess(
        cms.management.documents.$putDocument(
          documentRef(spongeBobSocialX),
          spongeBobSocialX.content,
        ),
      );

      await expectSuccess(
        cms.management.documents.$putDocument(
          documentRef(spongeBobSocialReddit),
          spongeBobSocialReddit.content,
        ),
      );

      await expectSuccess(
        cms.management.documents.$putDocument(
          documentRef(spongeBobAuthor),
          spongeBobAuthor.content,
        ),
      );
    });

    test('Author document and its socials should be persisted in their respective stores', () => {
      const persistence = cms.persistence;
      const authors = persistence.stores.get(id`author`)!.docs;
      const socials = persistence.stores.get(id`author__social-links`)!.docs;

      expect(authors.size).toBe(1);
      expect(socials.size).toBe(2);

      expect(authors.keys()).toContain('author/sponge-bob/default');
      expect(socials.keys()).toContain('author__social-links/sponge-bob-social-x/default');
      expect(socials.keys()).toContain('author__social-links/sponge-bob-social-reddit/default');
    });

    test('List documents should return non empty list', async () => {
      await expectSuccess(
        cms.management.documents.$listDocuments('author').map((docs) => docs.length),
        1,
      );

      await expectSuccess(
        cms.management.documents.$listDocuments('author__social-links').map((docs) => docs.length),
        2,
      );
    });

    test('Get document should return persisted document', async () => {
      await expectSuccess(
        cms.management.documents.$getDocument(documentRef(spongeBobAuthor)).map((option) => {
          return Option.isSome(option) ? documentRef(option.value).key : undefined;
        }),
        documentRef(spongeBobAuthor).key,
      );
    });

    describe('After deleting the document', () => {
      beforeEach(async () => {
        // Delete author document
        await expectSuccess(cms.management.documents.$deleteDocument(documentRef(spongeBobAuthor)));
      });

      // TODO: group documents should be removed
      test('Should have empty stores for authors [and their socials]', () => {
        expect(cms.persistence.stores.get(id`author`)?.docs.size).toBe(0);
        // expect(persistence.stores.get(id`author__social-links`)?.docs.size).toBe(0);
      });

      test('List documents should return empty list', async () => {
        await expectSuccess(cms.management.documents.$listDocuments('author'), []);
        // await expectSuccess(cms.management.documents.$listDocuments('author__social-links'), []);
      });

      test('Get document should return empty Option', async () => {
        await expectSuccess(
          cms.management.documents.$getDocument(documentRef(spongeBobAuthor)),
          Option.none(),
        );
      });
    });
  });
});
