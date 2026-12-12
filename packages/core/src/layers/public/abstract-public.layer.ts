import { Outcome } from 'defectless';
import {
  UnknownParams,
  Option,
  ContentFilter,
  ContentPagination,
  ContentSort,
  PagedResponse,
} from '../../common';
import { createPort, Framework, OuterError } from '../../kernel';
import { AssetUrl, MissingDocumentError, UploadedMediaAsset } from '../../model';
import { ContentDescriptor, PublicLayer } from './public.layer';

export abstract class AbstractPublicLayer<Config extends UnknownParams | undefined = undefined>
  implements PublicLayer<Config>
{
  public abstract readonly framework: Framework;

  public readonly $getContent = createPort<
    (
      store: string,
      path: string[],
      docId: string,
      variant: string,
      mediaType: string,
    ) => Option<Uint8Array | string | { url: string } | object>,
    OuterError
  >();

  public readonly $listContent = createPort<
    (
      store: string,
      path: string[],
      mediaType: string,
      variants: string[] | undefined,
      pagination: ContentPagination,
      filter: ContentFilter,
      sort: ContentSort,
    ) => PagedResponse<ContentDescriptor>,
    OuterError
  >();

  public readonly $resolveMedia = createPort<
    (path: string[], mediaId: string) => UploadedMediaAsset | AssetUrl,
    MissingDocumentError | OuterError
  >();

  public abstract afterPortsBound(): Outcome<void, never>;
}
