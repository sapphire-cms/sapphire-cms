import { getBuildParamsType, ParamDef } from '@sapphire-cms/core';

const moduleParamsDef = [
  {
    name: 'dist',
    type: 'string',
    required: false,
    description:
      'Path to the output directory, either absolute or relative to the project root. Defaults to `dist`.',
  },
  {
    name: 'formats',
    type: 'string',
    required: false,
    isList: true,
    description: 'Module formats in which bundles are generated. Defaults to `["esm", "cjs"]`.',
  },
  {
    name: 'minify',
    type: 'boolean',
    required: false,
    description: 'Whether to generate minified versions of the bundles. Defaults to `false`.',
  },
] as const satisfies ParamDef[];

const _params = getBuildParamsType(moduleParamsDef);
export type AotModuleParams = typeof _params;

// TODO: create type in core after defaults will be implemented
export type AotResolvedParams = {
  dist: string;
  formats: ('esm' | 'cjs')[];
  minify: boolean;
};

export function resolveParams(params: AotModuleParams): AotResolvedParams {
  return {
    dist: params.dist ?? 'dist',
    formats: (params.formats as ('esm' | 'cjs')[]) ?? ['esm', 'cjs'],
    minify: params.minify ?? false,
  };
}
