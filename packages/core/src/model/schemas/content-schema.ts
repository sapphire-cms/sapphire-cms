import { UnknownParams, deepClone } from '../../common';
import {
  CapabilityReferenceKey,
  DEFAULT_MODULE_NAME,
  id,
  Id,
  makeHiddenCollectionName,
} from '../../kernel';
import { ContentType } from '../common';

export type FieldTypeSchema = {
  name: CapabilityReferenceKey;
  params: UnknownParams;
};

export type FieldValidatorSchema = {
  name: CapabilityReferenceKey;
  params: UnknownParams;
};

export type FieldSchema = {
  name: Id;
  label?: string;
  description?: string;
  example?: string | number;
  // TODO: validate that default & example matches type
  default?: string | number | boolean;
  type: FieldTypeSchema;
  isList: boolean;
  required: boolean;
  index: boolean;
  validation: FieldValidatorSchema[];
  fields: FieldSchema[];
};

export type ContentVariantsSchema = {
  values: Id[];
  default: Id;
};

export type ContentSchema = {
  preset: Id;
  name: Id;
  extends?: CapabilityReferenceKey;
  label?: string;
  description?: string;
  type: ContentType;
  variants: ContentVariantsSchema;
  fields: FieldSchema[];
};

export type StoreSchema = ContentSchema & { store: Id };

export function createHiddenCollectionSchema(
  contentSchema: ContentSchema,
  groupFieldSchema: FieldSchema,
): ContentSchema {
  return {
    preset: contentSchema.preset,
    name: makeHiddenCollectionName(contentSchema.name, groupFieldSchema.name),
    label: groupFieldSchema.label,
    description: groupFieldSchema.description,
    type: ContentType.COLLECTION,
    variants: contentSchema.variants,
    fields: groupFieldSchema.fields || [],
  };
}

export function createHiddenStoreSchema(
  contentSchema: ContentSchema,
  groupFieldSchema: FieldSchema,
): StoreSchema {
  const hiddenCollectionSchema = createHiddenCollectionSchema(contentSchema, groupFieldSchema);
  return Object.assign(
    {
      store: getStore(hiddenCollectionSchema),
    },
    hiddenCollectionSchema,
  );
}

export function getStore(contentSchema: ContentSchema): Id {
  return contentSchema.preset === DEFAULT_MODULE_NAME
    ? contentSchema.name
    : id`${contentSchema.preset}-${contentSchema.name}`;
}

export function overloadContentSchema(base: ContentSchema, overload: ContentSchema): ContentSchema {
  const result = deepClone(base);

  result.preset = overload.preset;
  result.name = overload.name;
  result.extends = overload.extends;
  result.label = overload.label ?? result.label;
  result.description = overload.description ?? result.description;
  result.type = overload.type;
  result.variants = overload.variants;

  const fields = new Map(result.fields.map((field) => [field.name, field]));

  for (const field of overload.fields) {
    fields.set(field.name, {
      ...fields.get(field.name),
      ...deepClone(field),
    });
  }

  result.fields = Array.from(fields.values());

  return result;
}
