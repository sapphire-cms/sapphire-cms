import { IValidator, ValidationResult } from '../../../../common';
import { SapphireFieldValidator } from '../../fields-validation';

@SapphireFieldValidator({
  name: 'length',
  forTypes: ['string'] as const,
  params: [
    {
      name: 'min',
      required: false,
      description: 'Minimal length (inclusive).',
      type: 'number',
    },
    {
      name: 'max',
      required: false,
      description: 'Maximum length (inclusive).',
      type: 'number',
    },
  ] as const,
})
export class Length implements IValidator<string> {
  constructor(private readonly params: { min?: number; max?: number }) {}

  public validate(value: string): ValidationResult {
    const { min, max } = this.params;
    const length = Array.from(value).length;

    if (min !== undefined && length < min) {
      return ValidationResult.invalid(`Length must be at least ${min} characters`);
    }

    if (max !== undefined && length > max) {
      return ValidationResult.invalid(`Length must not exceed ${max} characters`);
    }

    return ValidationResult.valid();
  }
}
