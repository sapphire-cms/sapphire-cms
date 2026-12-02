import { expect, test } from 'vitest';
import { Time } from '../../../../../src';

const timeFieldType = new Time();

test.each([
  { input: '14:30:00', valid: true },
  { input: '00:00:00', valid: true },
  { input: '23:59:59', valid: true },
  { input: '09:05:01', valid: true },
  { input: '24:00:00', valid: false },
  { input: '12:60:00', valid: false },
  { input: '12:00:60', valid: false },
  { input: '9:30:00', valid: false },
  { input: '14:30', valid: false },
  { input: '14:30:00Z', valid: false },
  { input: '14:30:00.123', valid: false },
])('time type validation - $input', ({ input, valid }) => {
  expect(timeFieldType.validate(input).isValid).toBe(valid);
});
