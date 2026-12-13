import {
  Artifact,
  asSlug,
  DeliveredArtifact,
  DeliveryError,
  DeliveryLayer,
  Option,
  Slug,
} from '../../../src';
import { Outcome, success } from 'defectless';

export class InMemoryDeliveryLayer implements DeliveryLayer {
  public readonly storage = new Map<Slug, DeliveredArtifact>();

  public deliverArtefacts(artifacts: Artifact[]): Outcome<DeliveredArtifact[], DeliveryError> {
    const delivered: DeliveredArtifact[] = [];

    for (const artifact of artifacts) {
      const deliveredArtifact: DeliveredArtifact = Object.assign(
        {
          provider: 'test',
          resourcePath: artifact.slug,
        },
        artifact,
      );

      this.storage.set(artifact.slug, deliveredArtifact);
      delivered.push(deliveredArtifact);
    }

    return success(delivered);
  }

  public getArtifactContent(resourcePath: string): Outcome<Option<Uint8Array>, DeliveryError> {
    const deliveredArtifact = this.storage.get(asSlug(resourcePath));

    return deliveredArtifact
      ? success(Option.some(deliveredArtifact.content))
      : success(Option.none());
  }
}
