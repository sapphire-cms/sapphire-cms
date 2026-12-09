import { expect, test, expectTypeOf } from 'vitest';
import { buildParamsSchema, getBuildParamsType, ParamDef } from '../../src';

test('getBuildParamsType', () => {
  const paramDefs = [
    { name: 'host', type: 'string', required: true },
    { name: 'port', type: 'number', default: 8080 },
    { name: 'debug', type: 'boolean', default: false },
    { name: 'token', type: 'string' },
    {
      name: 'formats',
      type: 'string',
      isList: true,
      enum: ['esm', 'cjs'],
      default: ['esm'],
    },
    { name: 'plugins', type: 'string', isList: true },
    {
      name: 'logLevel',
      type: 'string',
      enum: ['debug', 'info', 'warn', 'error'],
      default: 'info',
    },
  ] as const satisfies readonly ParamDef[];

  const _params = getBuildParamsType(paramDefs);
  type TestParams = typeof _params;

  type ExpectedParamsType = {
    host: string;
    port: number;
    debug: boolean;
    formats: ('esm' | 'cjs')[];
    logLevel: 'debug' | 'info' | 'warn' | 'error';
  } & {
    token?: string | undefined;
    plugins?: string[] | undefined;
  };

  expectTypeOf<TestParams>().toEqualTypeOf<ExpectedParamsType>();

  const params: TestParams = {
    host: 'localhost',
    port: 8080,
    debug: false,
    formats: ['esm', 'cjs'],
    logLevel: 'warn',
  } satisfies TestParams;

  expectTypeOf(params).toEqualTypeOf<ExpectedParamsType>();
});

test('buildParamsSchema', () => {
  const paramDefs = [
    { name: 'host', type: 'string', required: true },
    { name: 'port', type: 'number', default: 8080 },
    { name: 'debug', type: 'boolean', default: false },
    { name: 'token', type: 'string' },
    {
      name: 'formats',
      type: 'string',
      isList: true,
      enum: ['esm', 'cjs'],
      default: ['esm'],
    },
    { name: 'plugins', type: 'string', isList: true },
  ] as const satisfies readonly ParamDef[];

  const schema = buildParamsSchema(paramDefs);

  const params = schema.parse({
    host: 'localhost',
  });

  const expected = {
    host: 'localhost',
    port: 8080,
    debug: false,
    formats: ['esm'],
  };

  expect(params).toEqual(expected);
});
