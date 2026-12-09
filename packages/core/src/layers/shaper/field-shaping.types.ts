import { Outcome } from 'defectless';
import {
  UnknownParamType,
  BuildParams,
  MapParamTypeArray,
  ParamDef,
  ParamTypes,
} from '../../common';
import { ShaperError } from '../../kernel';

export interface ITransformer<I, O> {
  transform(input: I): Outcome<O, ShaperError>;
}

export type FieldShaperMetadata<
  TForTypes extends (keyof ParamTypes)[],
  TParamDefs extends readonly ParamDef[],
> = {
  name: string;
  forTypes: TForTypes;
  params: TParamDefs;
};

export interface SapphireFieldShaperClass<
  TForTypes extends (keyof ParamTypes)[],
  TParamDefs extends readonly ParamDef[],
  Output extends UnknownParamType,
> {
  new (params: BuildParams<TParamDefs>): ITransformer<MapParamTypeArray<TForTypes>, Output>;
  __fieldShaperMetadata?: FieldShaperMetadata<TForTypes, TParamDefs>;
}

export type UnknownSapphireFieldShaperClass = new (
  params: never,
) => ITransformer<UnknownParamType, UnknownParamType>;
