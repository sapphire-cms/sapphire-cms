import { BuildParams, ParamDef } from '../../common';
import { IRenderer } from './renderer';

export type RendererMetadata<TParamDefs extends readonly ParamDef[]> = {
  name: string;
  params: TParamDefs;
};

export interface SapphireRendererClass<TParamDefs extends readonly ParamDef[]> {
  new (params: BuildParams<TParamDefs>): IRenderer;
  __rendererMetadata?: RendererMetadata<TParamDefs>;
}

export type UnknownSapphireRendererClass = new (params: never) => IRenderer;
