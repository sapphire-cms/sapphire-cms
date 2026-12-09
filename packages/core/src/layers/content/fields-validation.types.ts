import { BuildParams, IValidator, MapParamTypeArray, ParamDef, ParamTypes } from '../../common';

export type FieldValidatorMetadata<
  TForTypes extends (keyof ParamTypes)[],
  TParamDefs extends readonly ParamDef[],
> = {
  name: string;
  forTypes: TForTypes;
  params: TParamDefs;
};

export interface SapphireFieldValidatorClass<
  TForTypes extends (keyof ParamTypes)[],
  TParamDefs extends readonly ParamDef[],
> {
  new (params: BuildParams<TParamDefs>): IValidator<MapParamTypeArray<TForTypes>>;
  __fieldValidatorMetadata?: FieldValidatorMetadata<TForTypes, TParamDefs>;
}

export type UnknownSapphireFieldValidatorClass = new (params: never) => IValidator<never>;
