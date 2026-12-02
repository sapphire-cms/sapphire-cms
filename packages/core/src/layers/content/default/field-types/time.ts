import { IValidator, ValidationResult } from '../../../../common';
import { SapphireFieldType } from '../../fields-typing';

@SapphireFieldType({
  name: 'time',
  castTo: 'string',
  indexable: false,
  example: '14:30:00',
  params: [] as const,
})
export class Time implements IValidator<string> {
  public validate(value: string): ValidationResult {
    if (!/^(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d$/.test(value)) {
      return ValidationResult.invalid('Expected valid time in HH:mm:ss format');
    }

    return ValidationResult.valid();
  }
}
