import { expect, test } from 'vitest';
import {
  capability,
  ContentSchema,
  ContentType,
  getStore,
  id,
  overloadContentSchema,
} from '../../../src';

test.each([
  { preset: id`default`, name: id`docs`, store: id`docs` },
  { preset: id`blog`, name: id`article`, store: id`blog-article` },
])('getStore', ({ preset, name, store }) => {
  const schema: ContentSchema = {
    preset,
    name,
    type: ContentType.COLLECTION,
    variants: {
      values: [id`default`],
      default: id`default`,
    },
    fields: [],
  };

  expect(getStore(schema)).toBe(store);
});

test('overloadContentSchema', () => {
  const baseSchema: ContentSchema = {
    preset: id`blog`,
    name: id`tag`,
    label: 'Tag',
    description: 'A reusable label for classifying and discovering blog articles.',
    type: ContentType.COLLECTION,
    variants: {
      values: [id`default`],
      default: id`default`,
    },
    fields: [
      {
        name: id`name`,
        label: 'Name',
        description: 'Human-readable name of the tag.',
        type: {
          name: capability`text`,
          params: {},
        },
        isList: false,
        required: true,
        index: false,
        validation: [],
        fields: [],
      },
      {
        name: id`description`,
        label: 'Description',
        description: 'Short description of the topic represented by this tag.',
        type: {
          name: capability`text`,
          params: {},
        },
        isList: false,
        required: false,
        index: false,
        validation: [],
        fields: [],
      },
    ],
  };

  const overloadSchema: ContentSchema = {
    preset: id`default`,
    name: id`my-tag`,
    extends: capability`@blog/tag`,
    type: ContentType.COLLECTION,
    variants: {
      values: [id`en`, id`ru`],
      default: id`en`,
    },
    fields: [
      {
        name: id`description`,
        type: {
          name: capability`rich-text`,
          params: {},
        },
        isList: false,
        required: true,
        index: false,
        validation: [],
        fields: [],
      },
      {
        name: id`color`,
        label: 'Color',
        description:
          'Color used to visually distinguish the tag, typically a hexadecimal color code.',
        type: {
          name: capability`text`,
          params: {},
        },
        isList: false,
        required: false,
        index: false,
        validation: [],
        fields: [],
      },
    ],
  };

  const expected: ContentSchema = {
    preset: id`default`,
    name: id`my-tag`,
    extends: capability`@blog/tag`,
    label: 'Tag',
    description: 'A reusable label for classifying and discovering blog articles.',
    type: ContentType.COLLECTION,
    variants: {
      values: [id`en`, id`ru`],
      default: id`en`,
    },
    fields: [
      {
        name: id`name`,
        label: 'Name',
        description: 'Human-readable name of the tag.',
        type: {
          name: capability`text`,
          params: {},
        },
        isList: false,
        required: true,
        index: false,
        validation: [],
        fields: [],
      },
      {
        name: id`description`,
        label: 'Description',
        description: 'Short description of the topic represented by this tag.',
        type: {
          name: capability`rich-text`,
          params: {},
        },
        isList: false,
        required: true,
        index: false,
        validation: [],
        fields: [],
      },
      {
        name: id`color`,
        label: 'Color',
        description:
          'Color used to visually distinguish the tag, typically a hexadecimal color code.',
        type: {
          name: capability`text`,
          params: {},
        },
        isList: false,
        required: false,
        index: false,
        validation: [],
        fields: [],
      },
    ],
  };

  const overloaded = overloadContentSchema(baseSchema, overloadSchema);

  expect(overloaded).toEqual(expected);
});
