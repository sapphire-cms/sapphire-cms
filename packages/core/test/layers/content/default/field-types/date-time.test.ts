import { expect, test } from 'vitest';
import { DateTime } from '../../../../../src';

const dateTimeFieldType = new DateTime();

test.each([
  { input: '2026-11-23T13:30:00Z', valid: true },
  { input: '2024-02-29T00:00:00Z', valid: true },
  { input: '2026-11-23T23:59:59Z', valid: true },
  { input: '2026-02-29T13:30:00Z', valid: false },
  { input: '2026-11-31T13:30:00Z', valid: false },
  { input: '2026-11-23T24:00:00Z', valid: false },
  { input: '2026-11-23T13:60:00Z', valid: false },
  { input: '2026-11-23T13:30:60Z', valid: false },
  { input: '2026-11-23T13:30:00', valid: false },
  { input: '2026-11-23T13:30:00+01:00', valid: false },
  { input: '2026-11-23T13:30:00.123Z', valid: false },
])('date-time type validation - $input', ({ input, valid }) => {
  expect(dateTimeFieldType.validate(input).isValid).toBe(valid);
});
