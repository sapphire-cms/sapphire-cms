import { UnknownParams } from '../../common';
import { Layer } from '../../kernel';
import { UnknownSapphireFieldTypeClass } from './fields-typing.types';
import { UnknownSapphireFieldValidatorClass } from './fields-validation.types';

export interface ContentLayer<Config extends UnknownParams | undefined = undefined>
  extends Layer<Config> {
  fieldTypeFactories?: UnknownSapphireFieldTypeClass[];
  fieldValueValidatorFactories?: UnknownSapphireFieldValidatorClass[];
}
