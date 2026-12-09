import { UnknownParams } from '../../common';
import { Layer } from '../../kernel';
import { UnknownSapphireRendererClass } from './render-typing.types';

export interface RenderLayer<Config extends UnknownParams | undefined = undefined>
  extends Layer<Config> {
  rendererFactories?: UnknownSapphireRendererClass[];
}
