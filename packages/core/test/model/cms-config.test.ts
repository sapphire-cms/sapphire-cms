import { expect, test } from 'vitest';
import {
  CmsConfig,
  Context,
  id,
  interpolateModulesConfig,
  module,
  overloadCmsConfig,
} from '../../src';

test('overloadCmsConfig', () => {
  const baseConfig: CmsConfig = {
    config: {
      modules: [
        {
          module: id`cli`,
          config: {
            editor: 'gedit',
          },
        },
        {
          module: id`node`,
          config: {
            dataDir: './sapphire-cms-data',
            outputDir: './src/app/generated/cms',
          },
        },
      ],
    },
    layers: {
      bootstrap: module`@node`,
      persistence: module`@node`,
      backup: module`@github`,
      admin: module`@rest`,
      management: module`@rest`,
      platform: module`@node`,
      security: module`@simple-auth`,
      public: module`@rest`,
      media: module`@cloudinary`,
    },
  };

  const overloadConfig: CmsConfig = {
    profile: id`prod`,
    extends: './sapphire-cms.config.yaml',
    config: {
      modules: [
        {
          module: id`cli`,
          config: {
            editor: 'vim',
          },
        },
        {
          module: id`firebase`,
          config: {
            databaseId: 'sapphire-cms',
          },
        },
      ],
    },
    layers: {
      persistence: module`@firebase`,
      platform: module`@firebase`,
    },
  };

  const expected: CmsConfig = {
    profile: id`prod`,
    config: {
      modules: [
        {
          module: id`cli`,
          config: {
            editor: 'vim',
          },
        },
        {
          module: id`node`,
          config: {
            dataDir: './sapphire-cms-data',
            outputDir: './src/app/generated/cms',
          },
        },
        {
          module: id`firebase`,
          config: {
            databaseId: 'sapphire-cms',
          },
        },
      ],
    },
    layers: {
      bootstrap: module`@node`,
      persistence: module`@firebase`,
      backup: module`@github`,
      admin: module`@rest`,
      management: module`@rest`,
      platform: module`@firebase`,
      security: module`@simple-auth`,
      public: module`@rest`,
      media: module`@cloudinary`,
    },
  };

  const result = overloadCmsConfig(baseConfig, overloadConfig);

  expect(result).toEqual(expected);
});

test('interpolateModulesConfig', () => {
  const originalConfig: CmsConfig = {
    config: {
      modules: [
        {
          module: id`cli`,
          config: {
            editor: '${env.EDITOR}',
          },
        },
        {
          module: id`node`,
          config: {
            dataDir: './sapphire-cms-data',
            ssl: '${env.SSL}',
          },
        },
        {
          module: id`github`,
          config: {
            owner: 'sapphire-cms',
            repo: 'sapphire-cms-docs',
            branch: 'master',
            personalAccessToken: '${env.GITHUB_PERSONAL_ACCESS_TOKEN}',
          },
        },
      ],
    },
    layers: {},
  };

  const context: Context = {
    env: {
      EDITOR: 'gedit',
      GITHUB_PERSONAL_ACCESS_TOKEN: '123456789',
    },
  };

  const expected: CmsConfig = {
    config: {
      modules: [
        {
          module: id`cli`,
          config: {
            editor: 'gedit',
          },
        },
        {
          module: id`node`,
          config: {
            dataDir: './sapphire-cms-data',
            ssl: '',
          },
        },
        {
          module: id`github`,
          config: {
            owner: 'sapphire-cms',
            repo: 'sapphire-cms-docs',
            branch: 'master',
            personalAccessToken: '123456789',
          },
        },
      ],
    },
    layers: {},
  };

  const interpolated = interpolateModulesConfig(originalConfig, context);
  expect(interpolated).toEqual(expected);
});
