import { UnknownParams, UnknownParamType, IValidator } from '../../common';
import { CapabilityReference } from '../../kernel';

export interface IFieldType extends IValidator<UnknownParamType> {
  ref: CapabilityReference;
  castTo: 'string' | 'number' | 'boolean';
  indexable: boolean;
  params: UnknownParams;
  example?: string;
}
