import { failure, Outcome, program, success, SyncOutcome, SyncProgram } from 'defectless';
import { UnknownParams } from '../common';
import {
  CmsInitializationError,
  DeliveryError,
  ModuleReferenceKey,
  RenderError,
  Id,
  CapabilityReferenceKey,
} from '../kernel';
import { DeliveryLayer, IRenderer, RendererFactory } from '../layers';
import {
  Artifact,
  ContentMap,
  PipelineSchema,
  UnknownContentTypeError,
  UnknownDeliveryLayerError,
  UnknownRendererError,
} from '../model';

export class ContentMapRenderPipeline {
  public static create(
    pipelineSchema: PipelineSchema,
    rendererFactories: Map<CapabilityReferenceKey, RendererFactory>,
    deliveryLayers: Map<ModuleReferenceKey, DeliveryLayer<UnknownParams>>,
  ): SyncOutcome<
    ContentMapRenderPipeline,
    | UnknownContentTypeError
    | UnknownRendererError
    | UnknownDeliveryLayerError
    | CmsInitializationError
  > {
    return program(function* (): SyncProgram<
      ContentMapRenderPipeline,
      | UnknownContentTypeError
      | UnknownRendererError
      | UnknownDeliveryLayerError
      | CmsInitializationError
    > {
      const rendererFactory = rendererFactories.get(pipelineSchema.render.name);
      if (!rendererFactory) {
        return failure(new UnknownRendererError(pipelineSchema.render.name));
      }

      const parsedParams: UnknownParams = yield Outcome.fromSupplier(
        () => rendererFactory.paramsZodSchema.parse(pipelineSchema.render.params),
        (parsingError) =>
          new CmsInitializationError(
            `Invalid parameters for renderer ${rendererFactory.ref.key}`,
            parsingError,
          ),
      );

      const renderer = yield Outcome.fromSupplier(
        () => rendererFactory.instance(parsedParams),
        (err) =>
          new CmsInitializationError(
            `Failed to instantiate renderer ${pipelineSchema.render.name}`,
            err,
          ),
      );

      const deliveryLayer = deliveryLayers.get(pipelineSchema.target);
      if (!deliveryLayer) {
        return failure(new UnknownDeliveryLayerError(pipelineSchema.target));
      }

      return success(new ContentMapRenderPipeline(pipelineSchema.name, renderer, deliveryLayer));
    });
  }

  private constructor(
    public readonly name: Id,
    private readonly renderer: IRenderer,
    private readonly deliveryLayer: DeliveryLayer<UnknownParams>,
  ) {}

  public renderContentMap(contentMap: ContentMap): Outcome<void, RenderError | DeliveryError> {
    return this.renderer
      .renderContentMap(contentMap)
      .flatMap((artifacts: Artifact[]) => this.deliveryLayer.deliverArtefacts(artifacts))
      .map(() => {});
  }
}
