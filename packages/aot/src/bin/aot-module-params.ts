import { buildParamsSchema, getBuildParamsType, ParamDef } from '@sapphire-cms/core';

const moduleParamsDef = [
  {
    name: 'dist',
    type: 'string',
    required: false,
    description: 'Path to the output directory, either absolute or relative to the project root.',
    default: './dist',
  },
  {
    name: 'formats',
    type: 'string',
    required: false,
    isList: true,
    enum: ['esm', 'cjs'],
    default: ['esm', 'cjs'],
    description: 'Module formats in which bundles are generated.',
  },
  {
    name: 'minify',
    type: 'boolean',
    required: false,
    description: 'Whether to generate minified versions of the bundles.',
    default: false,
  },
] as const satisfies readonly ParamDef[];

const _params = getBuildParamsType(moduleParamsDef);
export type AotModuleParams = typeof _params;

export const aotParamsZodSchema = buildParamsSchema(moduleParamsDef);
