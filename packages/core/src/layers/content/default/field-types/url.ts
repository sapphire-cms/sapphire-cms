import { IValidator, ValidationResult } from '../../../../common';
import { SapphireFieldType } from '../../fields-typing';

@SapphireFieldType({
  name: 'url',
  castTo: 'string',
  indexable: false,
  example: 'https://sapphire-cms.io/home',
  params: [] as const,
})
export class Url implements IValidator<string> {
  public validate(value: string): ValidationResult {
    return URL.canParse(value)
      ? ValidationResult.valid()
      : ValidationResult.invalid(`String '${value}' is not valid URL.`);
  }
}
