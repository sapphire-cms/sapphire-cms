import { UnknownParams } from '../common';

export interface Layer<Config extends UnknownParams | undefined = undefined> {
  new?(config: Config): undefined;
}

export enum BaseLayerType {
  ADMIN = 'admin',
  BOOTSTRAP = 'bootstrap',
  MANAGEMENT = 'management',
  PERSISTENCE = 'persistence',
  PLATFORM = 'platform',
  SECURITY = 'security',
  MEDIA = 'media',
  PUBLIC = 'public',
}

export enum PluggableLayerType {
  CONTENT = 'content',
  RENDER = 'render',
  DELIVERY = 'delivery',
  SHAPER = 'shaper',
}

export const Layers = {
  ...BaseLayerType,
  ...PluggableLayerType,
} as const;

export type LayerType = (typeof Layers)[keyof typeof Layers];
