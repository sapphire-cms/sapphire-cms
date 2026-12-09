import { failure, Outcome, Program, program, success, SyncOutcome, SyncProgram } from 'defectless';
import { UnknownParams } from '../common';
import {
  CmsInitializationError,
  DeliveryError,
  ModuleReferenceKey,
  RenderError,
  ShaperError,
  Id,
  CapabilityReferenceKey,
} from '../kernel';
import { DeliveryLayer, DocumentShaper, IRenderer, RendererFactory } from '../layers';
import {
  Artifact,
  DeliveredArtifact,
  Document,
  DocumentContentInlined,
  DocumentShapingError,
  HydratedContentSchema,
  PipelineSchema,
  StoreMap,
  UnknownContentTypeError,
  UnknownDeliveryLayerError,
  UnknownDocumentShaperError,
  UnknownRendererError,
} from '../model';

export class DocumentRenderPipeline {
  public static create(
    pipelineSchema: PipelineSchema,
    publicHydratedContentSchemas: Map<CapabilityReferenceKey, HydratedContentSchema>,
    rendererFactories: Map<CapabilityReferenceKey, RendererFactory>,
    deliveryLayers: Map<ModuleReferenceKey, DeliveryLayer<UnknownParams>>,
    documentShapers: Map<CapabilityReferenceKey, DocumentShaper>,
  ): SyncOutcome<
    DocumentRenderPipeline,
    | UnknownContentTypeError
    | UnknownRendererError
    | UnknownDocumentShaperError
    | UnknownDeliveryLayerError
    | CmsInitializationError
  > {
    return program(function* (): SyncProgram<
      DocumentRenderPipeline,
      | UnknownContentTypeError
      | UnknownRendererError
      | UnknownDocumentShaperError
      | UnknownDeliveryLayerError
      | CmsInitializationError
    > {
      const contentSchema = publicHydratedContentSchemas.get(pipelineSchema.source);
      if (!contentSchema) {
        return failure(new UnknownContentTypeError(pipelineSchema.source));
      }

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

      const defaultDocumentShapers = documentShapers
        .entries()
        .filter(([shaperRef]) => !shaperRef.startsWith('@'))
        .map(([, shaper]) => shaper);
      const shapers: DocumentShaper[] = [...defaultDocumentShapers];

      for (const shaperName of pipelineSchema.shapers) {
        const shaper = documentShapers.get(shaperName);

        if (!shaper) {
          return failure(new UnknownDocumentShaperError(shaperName));
        }

        shapers.push(shaper);
      }

      return success(
        new DocumentRenderPipeline(
          pipelineSchema.name,
          contentSchema,
          renderer,
          shapers,
          deliveryLayer,
        ),
      );
    });
  }

  private constructor(
    public readonly name: Id,
    public readonly contentSchema: HydratedContentSchema,
    private readonly renderer: IRenderer,
    private readonly documentShapers: DocumentShaper[],
    private readonly deliveryLayer: DeliveryLayer<UnknownParams>,
  ) {}

  public renderDocument(
    document: Document<DocumentContentInlined>,
  ): Outcome<DeliveredArtifact, DocumentShapingError | ShaperError | RenderError | DeliveryError> {
    return program(function* (): Program<
      DeliveredArtifact,
      DocumentShapingError | ShaperError | RenderError | DeliveryError
    > {
      let shaped: DocumentContentInlined = document.content;

      for (const shaper of this.documentShapers) {
        shaped = yield shaper.shapeDocument(shaped, this.contentSchema);
      }

      document.content = shaped;

      const artifacts: Artifact[] = yield this.renderer.renderDocument(
        document,
        this.contentSchema,
      );

      const main = artifacts.filter((artifact) => artifact.isMain);
      if (!main.length) {
        return failure(new RenderError('Renderer must produce one main artifact.'));
      } else if (main.length > 1) {
        return failure(new RenderError('Renderer cannot produce multiple main artifacts.'));
      }

      const deliveredArtifacts: DeliveredArtifact[] =
        yield this.deliveryLayer.deliverArtefacts(artifacts);
      const mainArtifact: DeliveredArtifact | undefined = deliveredArtifacts.find(
        (deliveredArtifact) => deliveredArtifact.isMain,
      );

      return mainArtifact!;
    }, this);
  }

  public renderStoreMap(
    storeMap: StoreMap,
    contentSchema: HydratedContentSchema,
  ): Outcome<DeliveredArtifact[], RenderError | DeliveryError> {
    return program(function* (): Program<DeliveredArtifact[], RenderError | DeliveryError> {
      const artifacts: Artifact[] = yield this.renderer.renderStoreMap(storeMap, contentSchema);
      return this.deliveryLayer.deliverArtefacts(artifacts);
    }, this);
  }
}
