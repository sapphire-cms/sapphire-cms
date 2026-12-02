import { expect, test } from 'vitest';
import { Date } from '../../../../../src';

const dateFieldType = new Date();

test.each([
  { input: '2026-11-23', valid: true },
  { input: '2024-02-29', valid: true },
  { input: '2000-02-29', valid: true },
  { input: '1900-02-29', valid: false },
  { input: '2026-02-29', valid: false },
  { input: '2026-04-31', valid: false },
  { input: '2026-13-01', valid: false },
  { input: '2026-01-00', valid: false },
  { input: '2026-1-5', valid: false },
  { input: '23/11/2026', valid: false },
  { input: '23/11/2026', valid: false },
  { input: '2026-11-23T12:00:00Z', valid: false },
])('date type validation - $input', ({ input, valid }) => {
  expect(dateFieldType.validate(input).isValid).toBe(valid);
});
