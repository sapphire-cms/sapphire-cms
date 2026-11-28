import { z } from 'zod/mini';
import { FieldShaperSchema } from '../model';
import { ZCapabilityReferenceSchema, ZIdSchema, ZParamsSchema } from './common';

const ZFieldShaperSchema = z.object({
  fieldShaper: ZCapabilityReferenceSchema,
  params: ZParamsSchema,
});

const ZFieldPipelineSchema = z.pipe(
  z.object({
    source: ZIdSchema,
    target: z.optional(ZIdSchema),
    shapers: z._default(
      z.array(
        z.union([
          z.pipe(
            ZCapabilityReferenceSchema,
            z.transform(
              (fieldShaper): FieldShaperSchema => ({
                fieldShaper,
                params: {},
              }),
            ),
          ),
          ZFieldShaperSchema,
        ]),
      ),
      [],
    ),
  }),
  z.transform((schema) => ({
    ...schema,
    target: schema.target ?? schema.source,
  })),
);

export const ZShaperSchema = z.object({
  name: ZIdSchema,
  for: ZCapabilityReferenceSchema,
  fields: z._default(z.array(ZFieldPipelineSchema), []),
});
