import { defineConfig, globalIgnores } from 'eslint/config';
import { fixupConfigRules, fixupPluginRules } from '@eslint/compat';
import typescriptEslint from '@typescript-eslint/eslint-plugin';
import globals from 'globals';
import tsParser from '@typescript-eslint/parser';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import js from '@eslint/js';
import { FlatCompat } from '@eslint/eslintrc';
import boundaries from 'eslint-plugin-boundaries';
import portNamingConvention from './eslint-rules/port-naming-convention';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const compat = new FlatCompat({
  baseDirectory: __dirname,
  recommendedConfig: js.configs.recommended,
  allConfig: js.configs.all,
});

export default defineConfig([
  globalIgnores(['**/dist/', '**/build/', '**/node_modules/']),
  {
    extends: fixupConfigRules(
      compat.extends(
        'eslint:recommended',
        'plugin:@typescript-eslint/recommended',
        'plugin:import/errors',
        'plugin:import/warnings',
        'plugin:import/typescript',
      ),
    ),

    settings: {
      'import/resolver': {
        typescript: true,
        node: true,
      },
    },

    plugins: {
      '@typescript-eslint': fixupPluginRules(typescriptEslint),
      boundaries,
      sapphire: {
        rules: {
          'port-naming-convention': portNamingConvention,
        },
      },
    },

    languageOptions: {
      globals: {
        ...globals.node,
      },

      parser: tsParser,
      ecmaVersion: 5,
      sourceType: 'module',

      parserOptions: {
        projectService: true,
      },
    },

    rules: {
      '@typescript-eslint/explicit-module-boundary-types': 'error',
      '@typescript-eslint/no-explicit-any': 'error',

      '@typescript-eslint/no-unused-vars': [
        'error',
        {
          args: 'all',
          argsIgnorePattern: '^_',
          varsIgnorePattern: '^_',
          caughtErrorsIgnorePattern: '^_',
        },
      ],

      '@typescript-eslint/explicit-member-accessibility': [
        'error',
        {
          accessibility: 'explicit',
          overrides: {
            constructors: 'no-public',
          },
        },
      ],

      '@typescript-eslint/member-ordering': [
        'error',
        {
          default: [
            'signature',
            'public-static-field',
            'protected-static-field',
            'private-static-field',
            'instance-field',
            'public-static-method',
            'constructor',
            'public-instance-method',
            'protected-instance-method',
            'private-instance-method',
            'protected-static-method',
            'private-static-method',
          ],
        },
      ],

      '@typescript-eslint/prefer-readonly': 'error',

      'no-irregular-whitespace': 'error',
      'no-multiple-empty-lines': 'error',

      '@typescript-eslint/restrict-template-expressions': [
        'error',
        {
          allowAny: false,
          allowArray: false,
          allowBoolean: true,
          allowNullish: false,
          allowNumber: true,
          allowRegExp: false,
          allowNever: false,
          allow: [],
        },
      ],

      'import/order': [
        'error',
        {
          groups: ['builtin', 'external', 'internal', 'parent', 'sibling', 'index'],

          alphabetize: {
            order: 'asc',
            caseInsensitive: true,
          },
        },
      ],

      'no-restricted-syntax': [
        'error',
        {
          selector: 'ThrowStatement',
          message: '`throw` statements are not allowed. Use defectless Outcome instead.',
        },
        {
          selector: 'TryStatement',
          message: 'Avoid try/catch. Use Outcome-based error handling instead.',
        },
      ],

      'boundaries/no-private': [
        'error',
        {
          allowUncles: false,
        },
      ],

      'sapphire/port-naming-convention': 'error',
    },
  },
]);
