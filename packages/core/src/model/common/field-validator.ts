import { UnknownParams, UnknownParamType, IValidator } from '../../common';
import { CapabilityReference } from '../../kernel';

export interface IFieldValidator extends IValidator<UnknownParamType | undefined> {
  ref: CapabilityReference;
  forTypes: ('string' | 'number' | 'boolean')[];
  params: UnknownParams;
}
