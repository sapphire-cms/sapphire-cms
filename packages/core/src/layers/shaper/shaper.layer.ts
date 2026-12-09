import { UnknownParams } from '../../common';
import { Layer } from '../../kernel';
import { DocumentShaper } from './document-shaper';
import { UnknownSapphireFieldShaperClass } from './field-shaping.types';

export interface ShaperLayer<Config extends UnknownParams | undefined = undefined>
  extends Layer<Config> {
  fieldShaperFactories: UnknownSapphireFieldShaperClass[];
  documentShapers: Map<string, DocumentShaper>;
}
