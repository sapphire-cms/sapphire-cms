import {
  AssetUrl,
  asSlug,
  MediaAsset,
  MediaError,
  MediaLayer,
  Slug,
  UploadedMediaAsset,
} from '../../../src';
import { failure, Outcome, success } from 'defectless';

export class InMemoryMediaLayer implements MediaLayer {
  public store: Map<Slug, UploadedMediaAsset> | undefined;

  public prepareMediaRepo(): Outcome<void, MediaError> {
    this.store = new Map<Slug, UploadedMediaAsset>();
    return success();
  }

  public uploadAsset(mediaAsset: MediaAsset): Outcome<UploadedMediaAsset, MediaError> {
    if (!this.store) {
      return Outcome.failure(new MediaError('Media store is not ready'));
    }

    const uploadedAsset: UploadedMediaAsset = Object.assign(
      {
        provider: 'test',
        providerRef: mediaAsset.slug,
      },
      mediaAsset,
    );

    this.store.set(mediaAsset.slug, uploadedAsset);
    return success(uploadedAsset);
  }

  public getAsset(providerRef: string): Outcome<UploadedMediaAsset | AssetUrl, MediaError> {
    if (!this.store) {
      return Outcome.failure(new MediaError('Media store is not ready'));
    }

    const uploadedAsset = this.store.get(asSlug(providerRef));
    return uploadedAsset
      ? success(uploadedAsset)
      : failure(new MediaError(`Media asset ${providerRef} doesn't exist.`));
  }

  public thumbnail(providerRef: string): Outcome<UploadedMediaAsset | AssetUrl, MediaError> {
    if (!this.store) {
      return Outcome.failure(new MediaError('Media store is not ready'));
    }

    const uploadedAsset = this.store.get(asSlug(providerRef));
    return uploadedAsset
      ? success(uploadedAsset)
      : failure(new MediaError(`Media asset ${providerRef} doesn't exist.`));
  }

  public deleteAsset(providerRef: string): Outcome<void, MediaError> {
    if (!this.store) {
      return Outcome.failure(new MediaError('Media store is not ready'));
    }

    this.store.delete(asSlug(providerRef));
    return success();
  }
}
