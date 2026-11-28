import { z } from 'zod/mini';
import { ZIdSchema, ZModuleReferenceSchema, ZParamsSchema } from './common';

export const ZCmsConfigSchema = z.object({
  profile: z.optional(ZIdSchema),
  extends: z.optional(z.string()),

  config: z._default(
    z.object({
      modules: z._default(
        z.array(
          z.object({
            module: ZIdSchema,
            config: ZParamsSchema,
          }),
        ),
        [],
      ),
    }),
    { modules: [] },
  ),

  layers: z._default(
    z.object({
      bootstrap: z.optional(ZModuleReferenceSchema),
      persistence: z.optional(ZModuleReferenceSchema),
      backup: z.optional(ZModuleReferenceSchema),
      admin: z.optional(ZModuleReferenceSchema),
      management: z.optional(ZModuleReferenceSchema),
      public: z.optional(ZModuleReferenceSchema),
      platform: z.optional(ZModuleReferenceSchema),
      security: z.optional(ZModuleReferenceSchema),
      media: z.optional(ZModuleReferenceSchema),
    }),
    {},
  ),
});
