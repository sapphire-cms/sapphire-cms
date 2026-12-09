import { IValidator, ValidationResult } from '../../../../common';
import { asDocRef, DocumentReference } from '../../../../kernel';
import { SapphireFieldType } from '../../fields-typing';

@SapphireFieldType({
  name: 'reference',
  castTo: 'string',
  indexable: false,
  example: 'docs/core/field-types/tag:ru',
  params: [
    {
      name: 'store',
      description: 'Specifies the authorized store (content schema) that can be referenced.',
      type: 'string',
      required: true,
    },
  ] as const,
})
export class Reference implements IValidator<string> {
  constructor(private readonly params: { store: string }) {}

  public validate(value: string): ValidationResult {
    const validationRes = DocumentReference.validate(value);
    if (!validationRes.isValid) {
      return validationRes;
    }

    const ref = DocumentReference.safeParse(asDocRef(value));
    return ref.store === this.params.store
      ? ValidationResult.valid()
      : ValidationResult.invalid(
          `Reference point on the store ${ref.store} that is not authorized to this field.`,
        );
  }
}
