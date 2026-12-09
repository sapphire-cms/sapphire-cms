import { z } from 'zod/mini';
import { toZodRefinement } from '../common';
import {
  asModule,
  ModuleReference,
  asId,
  idValidator,
  CapabilityReference,
  asCapability,
} from '../kernel';

export const ZIdSchema = z.pipe(
  z.string().check(z.superRefine(toZodRefinement(idValidator))),
  z.transform(asId),
);

export const ZModuleReferenceSchema = z.pipe(
  z.string().check(z.superRefine(toZodRefinement(ModuleReference.validate))),
  z.transform(asModule),
);

export const ZCapabilityReferenceSchema = z.pipe(
  z.string().check(z.superRefine(toZodRefinement(CapabilityReference.validate))),
  z.transform(asCapability),
);

export const ZPrimitiveScalarSchema = z.union([z.string(), z.number(), z.boolean()]);

export const ZParamsSchema = z._default(
  z.record(z.string(), z.union([ZPrimitiveScalarSchema, z.array(ZPrimitiveScalarSchema)])),
  {},
);
