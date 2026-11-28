import { z } from 'zod/mini';
import { PipelineRenderer } from '../model';
import {
  ZCapabilityReferenceSchema,
  ZIdSchema,
  ZModuleReferenceSchema,
  ZParamsSchema,
} from './common';

const ZRendererSchema = z.object({
  name: ZCapabilityReferenceSchema,
  params: ZParamsSchema,
});

export const ZPipelineSchema = z.object({
  name: ZIdSchema,
  source: ZCapabilityReferenceSchema,
  target: ZModuleReferenceSchema,
  shapers: z._default(z.array(ZCapabilityReferenceSchema), []),
  render: z.union([
    z.pipe(
      ZCapabilityReferenceSchema,
      z.transform(
        (name): PipelineRenderer => ({
          name,
          params: {},
        }),
      ),
    ),
    ZRendererSchema,
  ]),
});
