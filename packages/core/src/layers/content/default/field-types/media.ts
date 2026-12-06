import { IValidator, ValidationResult } from '../../../../common';
import { asDocRef, DocumentReference, id } from '../../../../kernel';
import { SapphireFieldType } from '../../fields-typing';

@SapphireFieldType({
  name: 'media',
  castTo: 'string',
  indexable: false,
  params: [] as const,
})
export class Media implements IValidator<string> {
  public validate(value: string): ValidationResult {
    const validationRes = DocumentReference.validate(value);
    if (!validationRes.isValid) {
      return validationRes;
    }

    const ref = DocumentReference.safeParse(asDocRef(value));

    const err: string[] = [];

    if (ref.store != id`cms-media`) {
      err.push("Media reference should point on hidden collection 'cms-media'.");
    }

    if (!ref.docId) {
      err.push("Media reference should point to the document inside a collection 'cms-media'.");
    }

    return err.length ? ValidationResult.invalid(...err) : ValidationResult.valid();
  }
}
