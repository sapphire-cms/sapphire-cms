import { IValidator, ValidationResult } from '../../../../common';
import { SapphireFieldValidator } from '../../fields-validation';

@SapphireFieldValidator({
  name: 'pattern',
  forTypes: ['string'] as const,
  params: [
    {
      name: 'regex',
      required: true,
      description: 'Regular expression to match against.',
      type: 'string',
    },
  ] as const,
})
export class Pattern implements IValidator<string> {
  private readonly regex: RegExp;

  constructor(params: { regex: string }) {
    this.regex = new RegExp(params.regex);
  }

  public validate(value: string): ValidationResult {
    if (!this.regex.test(value)) {
      return ValidationResult.invalid(`Value must match pattern ${this.regex.source}`);
    }

    return ValidationResult.valid();
  }
}
