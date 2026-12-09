import { Outcome } from 'defectless';
import { z } from 'zod/mini';
import { buildParamsSchema, ParamDef, UnknownParamDefs, UnknownParams } from '../../common';
import { asId, CapabilityReference, ModuleReference, RenderError } from '../../kernel';
import {
  Artifact,
  ContentMap,
  Document,
  DocumentContentInlined,
  HydratedContentSchema,
  StoreMap,
} from '../../model';
import {
  RendererMetadata,
  SapphireRendererClass,
  UnknownSapphireRendererClass,
} from './render-typing.types';
import { IRenderer } from './renderer';

const RendererRegistry = new WeakMap<
  UnknownSapphireRendererClass,
  RendererMetadata<UnknownParamDefs>
>();

export function SapphireRenderer<TParamDefs extends readonly ParamDef[]>(config: {
  name: string;
  params: TParamDefs;
}): (target: SapphireRendererClass<TParamDefs>) => void {
  return (target) => {
    RendererRegistry.set(target, config);
  };
}

function getRendererMetadataFromClass(
  target: UnknownSapphireRendererClass,
): RendererMetadata<UnknownParamDefs> | undefined {
  return RendererRegistry.get(target);
}

export class Renderer implements IRenderer {
  constructor(
    private readonly moduleRef: ModuleReference,
    private readonly metadata: RendererMetadata<UnknownParamDefs>,
    public readonly params: UnknownParams,
    private readonly instance: IRenderer,
  ) {}

  public get ref(): CapabilityReference {
    return this.moduleRef.withCapability(asId(this.metadata.name));
  }

  public renderDocument(
    document: Document<DocumentContentInlined>,
    contentSchema: HydratedContentSchema,
  ): Outcome<Artifact[], RenderError> {
    return this.instance.renderDocument(document, contentSchema);
  }

  public renderStoreMap(
    storeMap: StoreMap,
    contentSchema: HydratedContentSchema,
  ): Outcome<Artifact[], RenderError> {
    return this.instance.renderStoreMap(storeMap, contentSchema);
  }

  public renderContentMap(contentMap: ContentMap): Outcome<Artifact[], RenderError> {
    return this.instance.renderContentMap(contentMap);
  }
}

export class RendererFactory {
  private readonly metadata: RendererMetadata<UnknownParamDefs>;

  constructor(
    private readonly moduleRef: ModuleReference,
    private readonly rendererClass: UnknownSapphireRendererClass,
  ) {
    this.metadata = getRendererMetadataFromClass(rendererClass)!;
  }

  public get ref(): CapabilityReference {
    return this.moduleRef.withCapability(asId(this.metadata.name));
  }

  public get params(): UnknownParamDefs {
    return this.metadata.params;
  }

  public get paramsZodSchema(): z.ZodMiniType<UnknownParams> {
    return buildParamsSchema(this.metadata.params) as z.ZodMiniType<UnknownParams>;
  }

  public instance(params: UnknownParams): Renderer {
    return new Renderer(
      this.moduleRef,
      this.metadata,
      params,
      new this.rendererClass(params as never),
    );
  }
}
