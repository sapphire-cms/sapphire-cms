import { z } from 'zod/mini';
import { buildParamsSchema, ParamDef, UnknownParamDefs, UnknownParams } from '../../common';
import { asId, Id, Layer, Layers, LayerType } from '../../kernel';
import { AdminLayer } from '../admin';
import { ContentLayer } from '../content';
import { DeliveryLayer } from '../delivery';
import { ManagementLayer } from '../management';
import { MediaLayer } from '../media';
import { PersistenceLayer } from '../persistence';
import { PlatformLayer } from '../platform';
import { PublicLayer } from '../public';
import { RenderLayer } from '../render';
import { SecurityLayer } from '../security';
import { ShaperLayer } from '../shaper';
import { BootstrapLayer } from './bootstrap.layer';
import { ModuleMetadata, SapphireModuleClass, UnknownSapphireModuleClass } from './bootstrap.types';

const ModuleRegistry = new WeakMap<
  UnknownSapphireModuleClass,
  ModuleMetadata<UnknownParamDefs, never>
>();

export function SapphireModule<TParamDefs extends readonly ParamDef[]>(
  options: ModuleMetadata<TParamDefs>,
): (target: SapphireModuleClass<TParamDefs>) => void {
  return (target: SapphireModuleClass<TParamDefs>) => {
    ModuleRegistry.set(target, options);
    target.__moduleMetadata = options;
  };
}

function getModuleMetadata(
  target: UnknownSapphireModuleClass,
): ModuleMetadata<UnknownParamDefs, never> | undefined {
  return ModuleRegistry.get(target);
}

export class Module {
  private readonly layers = new Map<LayerType, Layer<UnknownParams>>();

  constructor(
    private readonly metadata: ModuleMetadata<UnknownParamDefs, never>,
    private readonly params?: UnknownParams,
  ) {}

  public get name(): string {
    return this.metadata.name;
  }

  public get contentLayer(): ContentLayer<UnknownParams> | undefined {
    return this.getLayer<ContentLayer<UnknownParams>>(Layers.CONTENT);
  }

  public get bootstrapLayer(): BootstrapLayer<UnknownParams> | undefined {
    return this.getLayer<BootstrapLayer<UnknownParams>>(Layers.BOOTSTRAP);
  }

  public get persistenceLayer(): PersistenceLayer<UnknownParams> | undefined {
    return this.getLayer<PersistenceLayer<UnknownParams>>(Layers.PERSISTENCE);
  }

  public get adminLayer(): AdminLayer<UnknownParams> | undefined {
    return this.getLayer<AdminLayer<UnknownParams>>(Layers.ADMIN);
  }

  public get managementLayer(): ManagementLayer<UnknownParams> | undefined {
    return this.getLayer<ManagementLayer<UnknownParams>>(Layers.MANAGEMENT);
  }

  public get platformLayer(): PlatformLayer<UnknownParams> | undefined {
    return this.getLayer<PlatformLayer<UnknownParams>>(Layers.PLATFORM);
  }

  public get renderLayer(): RenderLayer<UnknownParams> | undefined {
    return this.getLayer<RenderLayer<UnknownParams>>(Layers.RENDER);
  }

  public get deliveryLayer(): DeliveryLayer<UnknownParams> | undefined {
    return this.getLayer<DeliveryLayer<UnknownParams>>(Layers.DELIVERY);
  }

  public get securityLayer(): SecurityLayer<unknown, UnknownParams> | undefined {
    return this.getLayer<SecurityLayer<unknown, UnknownParams>>(Layers.SECURITY);
  }

  public get mediaLayer(): MediaLayer<UnknownParams> | undefined {
    return this.getLayer<MediaLayer<UnknownParams>>(Layers.MEDIA);
  }

  public get publicLayer(): PublicLayer<UnknownParams> | undefined {
    return this.getLayer<PublicLayer<UnknownParams>>(Layers.MEDIA);
  }

  public get shaperLayer(): ShaperLayer<UnknownParams> | undefined {
    return this.getLayer<ShaperLayer<UnknownParams>>(Layers.SHAPER);
  }

  public getLayer<L extends Layer<UnknownParams>>(layerType: LayerType): L | undefined {
    if (!this.layers.has(layerType) && this.metadata.layers[layerType]) {
      this.layers.set(layerType, new this.metadata.layers[layerType]!(this.params as never));
    }
    return this.layers.get(layerType) as L | undefined;
  }
}

export class ModuleFactory {
  private readonly metadata: ModuleMetadata<UnknownParamDefs, never>;

  constructor(moduleClass: SapphireModuleClass<UnknownParamDefs>) {
    this.metadata = getModuleMetadata(moduleClass)!;
  }

  public get name(): Id {
    return asId(this.metadata.name);
  }

  public get params(): UnknownParamDefs {
    return this.metadata.params;
  }

  public providesLayer(layerType: LayerType): boolean {
    return !!this.metadata.layers[layerType];
  }

  public get paramsZodSchema(): z.ZodMiniType<UnknownParams> {
    return buildParamsSchema(this.metadata.params) as z.ZodMiniType<UnknownParams>;
  }

  public instance(params?: UnknownParams): Module {
    return new Module(this.metadata, params);
  }
}
