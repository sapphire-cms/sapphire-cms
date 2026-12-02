import { expect, test } from 'vitest';
import { Length } from '../../../../../src';

const length = new Length({ min: 2, max: 5 });

test.each([
  { input: '', valid: false },
  { input: 'a', valid: false },
  { input: 'ab', valid: true },
  { input: 'abc', valid: true },
  { input: 'abcde', valid: true },
  { input: 'abcdef', valid: false },
  { input: '日本語', valid: true },
  { input: '4', valid: false },
  { input: '44', valid: true },
  { input: '44444', valid: true },
  { input: '444444', valid: false },
])('length validation when input is "$input"', ({ input, valid }) => {
  expect(length.validate(input).isValid).toBe(valid);
});

test.each([
  // Lower bound only
  { params: { min: 3 }, input: 'ab', valid: false },
  { params: { min: 3 }, input: 'abc', valid: true },
  { params: { min: 3 }, input: 'abcdef', valid: true },

  // Upper bound only
  { params: { max: 3 }, input: '', valid: true },
  { params: { max: 3 }, input: 'abc', valid: true },
  { params: { max: 3 }, input: 'abcd', valid: false },

  // Exact length
  { params: { min: 3, max: 3 }, input: 'ab', valid: false },
  { params: { min: 3, max: 3 }, input: 'abc', valid: true },
  { params: { min: 3, max: 3 }, input: 'abcd', valid: false },

  // Zero bounds
  { params: { min: 0 }, input: '', valid: true },
  { params: { max: 0 }, input: '', valid: true },
  { params: { max: 0 }, input: 'a', valid: false },

  // No bounds
  { params: {}, input: '', valid: true },
  { params: {}, input: 'abcdef', valid: true },
])('length validation with $params when input is "$input"', ({ params, input, valid }) => {
  const length = new Length(params);

  expect(length.validate(input).isValid).toBe(valid);
});
