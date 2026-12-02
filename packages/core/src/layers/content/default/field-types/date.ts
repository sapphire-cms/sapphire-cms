import { IValidator, ValidationResult } from '../../../../common';
import { SapphireFieldType } from '../../fields-typing';

@SapphireFieldType({
  name: 'date',
  castTo: 'string',
  indexable: true,
  example: '2026-11-23',
  params: [] as const,
})
export class Date implements IValidator<string> {
  public validate(value: string): ValidationResult {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      return ValidationResult.invalid('Expected date in YYYY-MM-DD format');
    }

    const timestamp = globalThis.Date.parse(value);

    if (
      Number.isNaN(timestamp) ||
      new globalThis.Date(timestamp).toISOString().slice(0, 10) !== value
    ) {
      return ValidationResult.invalid('Invalid calendar date');
    }

    return ValidationResult.valid();
  }
}
