import { z } from 'zod/mini';
import { BuildParams, ParamDef } from './common.types';

export function getBuildParamsType<const TParamDefs extends readonly ParamDef[]>(
  _paramDefs: TParamDefs,
): BuildParams<TParamDefs> {
  return null as unknown as BuildParams<TParamDefs>;
}

export function buildParamsSchema<const TParamDefs extends readonly ParamDef[]>(
  paramDefs: TParamDefs,
): z.ZodMiniType<BuildParams<TParamDefs>> {
  const shape: Record<string, z.ZodMiniType> = {};

  for (const paramDef of paramDefs) {
    shape[paramDef.name] = buildParamSchema(paramDef);
  }

  return z.object(shape) as unknown as z.ZodMiniType<BuildParams<TParamDefs>>;
}

function buildParamSchema(paramDef: ParamDef): z.ZodMiniType {
  let schema: z.ZodMiniType;

  if (paramDef.enum !== undefined) {
    schema = z.literal(paramDef.enum);
  } else {
    switch (paramDef.type) {
      case 'string':
        schema = z.string();
        break;
      case 'number':
        schema = z.number();
        break;
      case 'boolean':
        schema = z.boolean();
        break;
    }
  }

  if (paramDef.isList) {
    schema = z.array(schema);
  }

  if (paramDef.default !== undefined) {
    schema = z._default(schema, paramDef.default);
  } else if (!paramDef.required) {
    schema = z.optional(schema);
  }

  return schema;
}
