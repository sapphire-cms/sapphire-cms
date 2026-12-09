import { BuildParams, IValidator, ParamDef, ParamTypes } from '../../common';

export type FieldTypeMetadata<
  TCastTo extends keyof ParamTypes,
  TParamDefs extends readonly ParamDef[],
> = {
  name: string;
  castTo: TCastTo;
  indexable: boolean;
  params: TParamDefs;
  example?: string;
};

export interface SapphireFieldTypeClass<
  TCastTo extends keyof ParamTypes,
  TParamDefs extends readonly ParamDef[],
> {
  new (params: BuildParams<TParamDefs>): IValidator<ParamTypes[TCastTo]>;
  __fieldTypeMetadata?: FieldTypeMetadata<TCastTo, TParamDefs>;
}

export type UnknownSapphireFieldTypeClass = new (params: never) => IValidator<never>;
