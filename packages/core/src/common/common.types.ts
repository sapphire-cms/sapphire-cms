export type ParamTypes = {
  string: string;
  number: number;
  boolean: boolean;
};

// Helper to map an array of keys to their types
export type MapParamTypeArray<T extends readonly (keyof ParamTypes)[]> = ParamTypes[T[number]];

export type UnknownParamType = string | number | boolean;

type ResolveParamType<
  P extends keyof ParamTypes,
  IsList extends boolean | undefined,
> = IsList extends true ? ParamTypes[P][] : ParamTypes[P];

type ParamDefBase<P extends keyof ParamTypes> = {
  name: string;
  description?: string;
  type: P;
  enum?: readonly ParamTypes[P][];
  required?: boolean;
};

export type ParamDef<ParamType extends keyof ParamTypes = keyof ParamTypes> = {
  [P in ParamType]: ParamDefBase<P> &
    (
      | {
          isList?: false;
          example?: ResolveParamType<P, false>;
          default?: ResolveParamType<P, false>;
        }
      | {
          isList: true;
          example?: ResolveParamType<P, true>;
          default?: ResolveParamType<P, true>;
        }
    );
}[ParamType];

type IsRequiredParam<F extends ParamDef> = F extends { required: true }
  ? true
  : F extends { default: UnknownParamType | readonly UnknownParamType[] }
    ? true
    : false;

type ResolveParamScalar<F extends ParamDef> = F extends { enum: readonly (infer V)[] }
  ? V
  : ParamTypes[F['type']];

type ResolveParamValue<F extends ParamDef> = F extends { isList: true }
  ? ResolveParamScalar<F>[]
  : ResolveParamScalar<F>;

export type BuildParams<T extends readonly ParamDef[]> = {
  [K in T[number] as IsRequiredParam<K> extends true ? K['name'] : never]-?: ResolveParamValue<K>;
} & {
  [K in T[number] as IsRequiredParam<K> extends true ? never : K['name']]?: ResolveParamValue<K>;
};

export type UnknownParamDefs = readonly ParamDef[];
export type UnknownParams = Record<string, UnknownParamType | UnknownParamType[]>;
