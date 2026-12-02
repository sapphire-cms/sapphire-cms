import { expect, test } from 'vitest';
import { Url } from '../../../../../src';

const urlFieldType = new Url();

test.each([
  { input: 'https://sapphire-cms.io', valid: true },
  { input: 'http://localhost:8080', valid: true },
  { input: 'https://example.com/a', valid: true },
  { input: 'ftp://example.com', valid: true },
  { input: 'mailto:hello@test.com', valid: true },
  { input: 'example.com', valid: false },
  { input: '/articles/hello', valid: false },
  { input: 'hello world', valid: false },
  { input: '', valid: false },
])('url type validation - $input', ({ input, valid }) => {
  expect(urlFieldType.validate(input).isValid).toBe(valid);
});
