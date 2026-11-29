import { z } from 'zod/mini';
import { ZIdSchema } from './common';

const ZWebModule = z.object({
  name: ZIdSchema,
  root: z.string(),
  mount: z.string(),
  spa: z._default(z.boolean(), false),
});

const ZBundleConfig = z.object({
  exclude: z._default(z.array(z.string()), []),
});

const ZPlatformAdapter = z.object({
  name: ZIdSchema,
  path: z.string(),
  bundle: z._default(ZBundleConfig, { exclude: [] }),
});

const ZPreset = z.object({
  name: ZIdSchema,
  label: z.optional(z.string()),
  description: z.optional(z.string()),
  schemas: z._default(z.array(z.string()), []),
});

export const ZManifestSchema = z.object({
  modules: z._default(z.array(z.string()), []),
  web: z._default(z.array(ZWebModule), []),
  platformAdapters: z._default(z.array(ZPlatformAdapter), []),
  presets: z._default(z.array(ZPreset), []),
});
