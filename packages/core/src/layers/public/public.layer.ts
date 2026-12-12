import {
  UnknownParams,
  Option,
  ContentFilter,
  ContentPagination,
  ContentSort,
  PagedResponse,
} from '../../common';
import { AfterPortsBoundAware, HttpLayer, Layer, OuterError, Port } from '../../kernel';
import { AssetUrl, Encoding, MissingDocumentError, UploadedMediaAsset } from '../../model';

export type ContentDescriptor = {
  store: string;
  path: string[];
  docId: string;
  variant: string;
  mediaType: string;
  encoding: Encoding;
  index: {
    [field: string]: string | number | boolean | (string | number | boolean)[];
  };
};

export interface PublicLayer<Config extends UnknownParams | undefined = undefined>
  extends Layer<Config>,
    HttpLayer,
    AfterPortsBoundAware {
  $getContent: Port<
    (
      store: string,
      path: string[],
      docId: string,
      variant: string,
      mediaType: string,
    ) => Option<Uint8Array | string | { url: string } | object>,
    OuterError
  >;

  $listContent: Port<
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
  >;

  $resolveMedia: Port<
    (path: string[], mediaId: string) => UploadedMediaAsset | AssetUrl,
    MissingDocumentError | OuterError
  >;
}
