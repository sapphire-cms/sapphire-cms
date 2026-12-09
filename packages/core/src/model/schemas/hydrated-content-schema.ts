import { CapabilityReference, Id } from '../../kernel';
import { ContentType, IFieldType, IFieldValidator } from '../common';
import { ContentSchema, ContentVariantsSchema } from './content-schema';

export type HydratedFieldSchema = {
  name: Id;
  label?: string;
  description?: string;
  example?: string | number;
  default?: string | number | boolean;
  type: IFieldType;
  isList: boolean;
  required: boolean;
  index: boolean;
  validation: IFieldValidator[];
  fields: HydratedFieldSchema[];
};

export type HydratedContentSchema = {
  ref: CapabilityReference;
  dry: ContentSchema;
  extends?: CapabilityReference;
  store: Id;
  label?: string;
  description?: string;
  type: ContentType;
  variants: ContentVariantsSchema;
  fields: HydratedFieldSchema[];
};
