import { failure, Outcome, success } from 'defectless';
import { UnknownParams, Option } from '../../common';
import { ShaperError, DocumentReference } from '../../kernel';
import { ITransformer, MediaLayer, PersistenceLayer } from '../../layers';
import { MissingDocumentError } from '../../model';

export class MediaResolverFieldShaper implements ITransformer<string, string> {
  constructor(
    private readonly persistenceLayer: PersistenceLayer<UnknownParams>,
    private readonly mediaLayer: MediaLayer<UnknownParams>,
  ) {}

  public transform(mediaDocRef: string): Outcome<string, ShaperError> {
    return DocumentReference.parse(mediaDocRef)
      .flatMap((ref) =>
        this.persistenceLayer
          .getFromTree(ref.store, ref.path, ref.docId!, ref.variant!)
          .flatMap((docOption) => {
            if (Option.isSome(docOption)) {
              return success(docOption.value.content.providerRef as string);
            } else {
              return failure(new MissingDocumentError(ref));
            }
          })
          .flatMap((providerRef) => this.mediaLayer.getAsset(providerRef))
          .map((res) => {
            return 'url' in res ? res.url : MediaResolverFieldShaper.toCanonicalUri(ref);
          }),
      )
      .mapFailure((err) => new ShaperError('Failed to resolve media', err));
  }

  private static toCanonicalUri(mediaRef: DocumentReference): string {
    const ref = [...mediaRef.path, mediaRef.docId].join('/');
    return `${mediaRef.store}:${ref}`;
  }
}
