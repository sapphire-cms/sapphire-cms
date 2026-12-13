import { capability, ContentSchema, ContentType, DEFAULT_MODULE_NAME, id } from '../../../src';

export const authorContentSchema: ContentSchema = {
  preset: DEFAULT_MODULE_NAME,
  name: id`author`,
  type: ContentType.COLLECTION,
  variants: {
    values: [id`default`],
    default: id`default`,
  },
  fields: [
    {
      name: id`name`,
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
      name: id`bio`,
      type: {
        name: capability`rich-text`,
        params: {},
      },
      isList: false,
      required: false,
      index: false,
      validation: [],
      fields: [],
    },
    {
      name: id`avatar`,
      type: {
        name: capability`media`,
        params: {},
      },
      isList: false,
      required: false,
      index: false,
      validation: [],
      fields: [],
    },
    {
      name: id`expertise`,
      type: {
        name: capability`tag`,
        params: {
          values: ['IT', 'finances', 'sport'],
          multiple: true,
        },
      },
      isList: false,
      required: false,
      index: false,
      validation: [],
      fields: [],
    },
    {
      name: id`social-links`,
      type: {
        name: capability`group`,
        params: {},
      },
      isList: true,
      required: false,
      index: false,
      validation: [],
      fields: [
        {
          name: id`platform`,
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
          name: id`url`,
          type: {
            name: capability`url`,
            params: {},
          },
          isList: false,
          required: true,
          index: false,
          validation: [],
          fields: [],
        },
        {
          name: id`label`,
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
    },
  ],
};
