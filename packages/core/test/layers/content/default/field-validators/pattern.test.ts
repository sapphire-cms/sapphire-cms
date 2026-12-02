import { expect, test } from 'vitest';
import { Pattern } from '../../../../../src';

const pattern = new Pattern({ regex: '^[a-z][a-z0-9-]*$' });

test.each([
  { input: '', valid: false },
  { input: 'a', valid: true },
  { input: 'hello', valid: true },
  { input: 'hello-world', valid: true },
  { input: 'hello-42', valid: true },
  { input: 'Hello', valid: false },
  { input: '42hello', valid: false },
  { input: '-hello', valid: false },
  { input: 'hello_world', valid: false },
  { input: 'hello world', valid: false },
  { input: ' hello', valid: false },
  { input: 'hello ', valid: false },
  { input: '日本語', valid: false },
])('pattern validation when input is "$input"', ({ input, valid }) => {
  expect(pattern.validate(input).isValid).toBe(valid);
});

test.each([
  { regex: '\\d+', input: 'hello42', valid: true },
  { regex: '\\d+', input: 'hello', valid: false },
  { regex: '^\\d+$', input: 'hello42', valid: false },
  { regex: '^\\d+$', input: '42', valid: true },
  { regex: '^$', input: '', valid: true },
  { regex: '^$', input: 'hello', valid: false },
  { regex: '', input: 'hello', valid: true },
  { regex: '^[a-z]{3}$', input: 'abc', valid: true },
  { regex: '^[a-z]{3}$', input: 'abcd', valid: false },
])('pattern $regex validation when input is "$input"', ({ regex, input, valid }) => {
  const pattern = new Pattern({ regex });

  expect(pattern.validate(input).isValid).toBe(valid);
});
