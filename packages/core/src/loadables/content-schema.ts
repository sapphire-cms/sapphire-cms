import { z } from 'zod/mini';
import { DEFAULT_MODULE_NAME, Id, id } from '../kernel';
import { ContentType, FieldTypeSchema, FieldValidatorSchema } from '../model';
import {
  ZCapabilityReferenceSchema,
  ZIdSchema,
  ZParamsSchema,
  ZPrimitiveScalarSchema,
} from './common';

const ZFieldTypeSchema = z.object({
  name: ZCapabilityReferenceSchema,
  params: ZParamsSchema,
});

const ZValidatorSchema = z.object({
  name: ZCapabilityReferenceSchema,
  params: ZParamsSchema,
});

type FieldShape = {
  name: Id;
  label?: string;
  description?: string;
  example?: string | number;
  default?: string | number | boolean;
  type: z.infer<typeof ZFieldTypeSchema>;
  isList: boolean;
  required: boolean;
  index: boolean;
  validation: Array<z.infer<typeof ZValidatorSchema>>;
  fields: FieldShape[];
};

const ZFieldSchema: z.ZodMiniType<FieldShape> = z.lazy(() =>
  z
    .object({
      name: ZIdSchema,
      label: z.optional(z.string()),
      description: z.optional(z.string()),
      example: z.optional(z.union([z.string(), z.number()])),
      default: z.optional(ZPrimitiveScalarSchema),
      type: z.union([
        z.pipe(
          ZCapabilityReferenceSchema,
          z.transform(
            (name): FieldTypeSchema => ({
              name,
              params: {},
            }),
          ),
        ),
        ZFieldTypeSchema,
      ]),
      isList: z._default(z.boolean(), false),
      required: z._default(z.boolean(), false),
      index: z._default(z.boolean(), false),
      validation: z._default(
        z.array(
          z.union([
            z.pipe(
              ZCapabilityReferenceSchema,
              z.transform(
                (name): FieldValidatorSchema => ({
                  name,
                  params: {},
                }),
              ),
            ),
            ZValidatorSchema,
          ]),
        ),
        [],
      ),
      fields: z._default(z.array(ZFieldSchema), []),
    })
    .check(
      z.superRefine((data, ctx) => {
        const isGroup = data.type.name === 'group';

        if (isGroup && !data.fields.length) {
          ctx.addIssue({
            path: ['fields'],
            code: 'custom',
            message: "'fields' must be present when type is 'group'",
          });
        }

        if (!isGroup && data.fields.length) {
          ctx.addIssue({
            path: ['fields'],
            code: 'custom',
            message: "'fields' must be omitted unless type is 'group'",
          });
        }
      }),
    ),
);

const ZContentVariantsSchema = z.pipe(
  z.object({
    values: z.array(ZIdSchema),
    default: z.optional(ZIdSchema),
  }),
  z.transform((schema) => {
    const allVariants = schema.values.length ? schema.values : [id`default`];
    const defaultVariant = schema.default ?? allVariants[0];

    return {
      values: allVariants,
      default: defaultVariant,
    };
  }),
);

export const ZContentSchema = z.object({
  preset: z._default(ZIdSchema, DEFAULT_MODULE_NAME),
  name: ZIdSchema,
  extends: z.optional(ZCapabilityReferenceSchema),
  label: z.optional(z.string()),
  description: z.optional(z.string()),
  type: z.enum(ContentType),
  variants: z._default(
    z.union([
      z.pipe(
        z.array(ZIdSchema),
        z.transform((variants) => {
          const allVariants = variants.length ? variants : [id`default`];
          const defaultVariant = allVariants[0];

          return {
            values: allVariants,
            default: defaultVariant,
          };
        }),
      ),
      ZContentVariantsSchema,
    ]),
    {
      values: [id`default`],
      default: id`default`,
    },
  ),
  fields: z.array(ZFieldSchema),
});
