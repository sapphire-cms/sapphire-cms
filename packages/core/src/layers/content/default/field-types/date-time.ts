import { IValidator, ValidationResult } from '../../../../common';
import { SapphireFieldType } from '../../fields-typing';

@SapphireFieldType({
  name: 'date-time',
  castTo: 'string',
  indexable: true,
  example: '2026-11-23T13:30:00Z',
  params: [] as const,
})
export class DateTime implements IValidator<string> {
  public validate(value: string): ValidationResult {
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(value)) {
      return ValidationResult.invalid('Expected date-time in YYYY-MM-DDTHH:mm:ssZ format');
    }

    const timestamp = globalThis.Date.parse(value);

    if (
      Number.isNaN(timestamp) ||
      new globalThis.Date(timestamp).toISOString().replace('.000Z', 'Z') !== value
    ) {
      return ValidationResult.invalid('Invalid date-time');
    }

    return ValidationResult.valid();
  }
}
