import { expect, test, describe } from 'vitest';
import {
  CapabilityReference,
  ContentSchema,
  ContentService,
  ContentType,
  ContentVariantsSchema,
  HydratedContentSchema,
  id,
} from '../../src';

describe('createDocumentId', () => {
  test.each([
    {
      preset: id`default`,
      name: id`docs`,
      store: id`docs`,
      providedDocId: undefined,
      prefix: 'docs',
    },
    {
      preset: id`blog`,
      name: id`article`,
      store: id`blog-article`,
      providedDocId: undefined,
      prefix: 'blog-article-',
    },
    {
      preset: id`default`,
      name: id`docs`,
      store: id`docs`,
      providedDocId: id`config`,
      prefix: 'config',
    },
    {
      preset: id`blog`,
      name: id`article`,
      store: id`blog-article`,
      providedDocId: id`config`,
      prefix: 'config',
    },
  ])('when non singleton', ({ preset, name, store, providedDocId, prefix }) => {
    const schema: HydratedContentSchema = {
      ref: new CapabilityReference(preset, name),
      dry: {} as unknown as ContentSchema,
      store,
      type: ContentType.COLLECTION,
      variants: {} as unknown as ContentVariantsSchema,
      fields: [],
    };

    const docId = ContentService.createDocumentId(schema, providedDocId);
    expect(docId.startsWith(prefix)).toBe(true);
  });

  test.each([
    {
      preset: id`default`,
      name: id`docs`,
      store: id`docs`,
      providedDocId: undefined,
      prefix: 'docs',
    },
    {
      preset: id`blog`,
      name: id`article`,
      store: id`blog-article`,
      providedDocId: undefined,
      prefix: 'blog-article',
    },
    {
      preset: id`default`,
      name: id`docs`,
      store: id`docs`,
      providedDocId: id`config`,
      prefix: 'docs',
    },
    {
      preset: id`blog`,
      name: id`article`,
      store: id`blog-article`,
      providedDocId: id`config`,
      prefix: 'blog-article',
    },
  ])('when singleton', ({ preset, name, store, providedDocId, prefix }) => {
    const schema: HydratedContentSchema = {
      ref: new CapabilityReference(preset, name),
      dry: {} as unknown as ContentSchema,
      store,
      type: ContentType.SINGLETON,
      variants: {} as unknown as ContentVariantsSchema,
      fields: [],
    };

    const docId = ContentService.createDocumentId(schema, providedDocId);
    expect(docId.startsWith(prefix)).toBe(true);
  });
});
