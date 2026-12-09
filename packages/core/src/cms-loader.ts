import { failure, Outcome, Program, program, success, SyncOutcome, SyncProgram } from 'defectless';
import { UnknownParams } from './common';
import {
  BaseLayerType,
  BootstrapError,
  CapabilityReference,
  DEFAULT_MODULE_NAME,
  DEFAULT_MODULE_REF,
  Env,
  Id,
  Layer,
  Layers,
  LayerType,
  ModuleReference,
  ModuleReferenceKey,
  PlatformError,
  PluggableLayerType,
  module,
} from './kernel';
import {
  AdminLayer,
  BootstrapLayer,
  ContentLayer,
  DefaultModule,
  DeliveryLayer,
  loadCmsConfig,
  LoadedPreset,
  ManagementLayer,
  MediaLayer,
  ModuleFactory,
  PersistenceLayer,
  PlatformLayer,
  PublicLayer,
  RenderLayer,
  SapphireModuleClass,
  SecurityLayer,
  ShaperLayer,
} from './layers';
import { CmsBootstrapLayer } from './layers/bootstrap/cms-bootstrap-layer';
import {
  CmsConfig,
  ContentSchema,
  FieldSchema,
  interpolateModulesConfig,
  ModuleConfig,
  PipelineSchema,
  ShaperSchema,
} from './model';
import { SapphireCms } from './sapphire-cms';
import { CmsContext } from './services';
import { MediaResolverDocumentShaper, MediaResolverFieldShaper } from './services/default-shapers';

const DEFAULT_MODULE = new ModuleFactory(DefaultModule).instance();

export type ModulesConfigMap = Record<
  Id,
  Record<string, string | number | boolean | Array<string | number | boolean>>
>;

export class CmsLoader {
  public readonly usedModules = new Set<Id>();
  private cmsConfig: CmsConfig | null = null;
  private modulesConfigMap: ModulesConfigMap | null = null;
  private loadedModules: SapphireModuleClass[] = [];
  private readonly moduleFactories = new Map<Id, ModuleFactory>();

  constructor(private readonly systemBootstrap: BootstrapLayer<UnknownParams>) {}

  public loadSapphireCms(profile?: string): Outcome<SapphireCms, BootstrapError | PlatformError> {
    return program(function* (): Program<SapphireCms, BootstrapError | PlatformError> {
      this.cmsConfig = yield loadCmsConfig(this.systemBootstrap, undefined, profile);
      this.modulesConfigMap = CmsLoader.modulesConfigToMap(this.cmsConfig!.config.modules);

      // Load modules
      this.loadedModules = yield this.systemBootstrap.loadModules();
      for (const moduleClass of this.loadedModules) {
        const moduleFactory = new ModuleFactory(moduleClass);
        this.moduleFactories.set(moduleFactory.name, moduleFactory);
      }

      // Platform should be created first to fetch the environment
      const platformLayer: PlatformLayer<UnknownParams> = yield this.createBaseLayer<
        PlatformLayer<UnknownParams>
      >(BaseLayerType.PLATFORM);

      const env: Env = yield platformLayer.getEnv();
      this.cmsConfig = interpolateModulesConfig(this.cmsConfig!, { env });
      this.modulesConfigMap = CmsLoader.modulesConfigToMap(this.cmsConfig!.config.modules);

      const bootstrapLayer: BootstrapLayer<UnknownParams> = yield this.createBootstrapLayer();
      const persistenceLayer: PersistenceLayer<UnknownParams> = yield this.createBaseLayer<
        PersistenceLayer<UnknownParams>
      >(BaseLayerType.PERSISTENCE);
      const backupLayer: PersistenceLayer<UnknownParams> = yield this.createBackupLayer();
      const mediaLayer: MediaLayer<UnknownParams> = yield this.createBaseLayer<
        MediaLayer<UnknownParams>
      >(BaseLayerType.MEDIA);
      const adminLayer: AdminLayer<UnknownParams> = yield this.createBaseLayer<
        AdminLayer<UnknownParams>
      >(BaseLayerType.ADMIN);
      const managementLayer: ManagementLayer<UnknownParams> = yield this.createBaseLayer<
        ManagementLayer<UnknownParams>
      >(BaseLayerType.MANAGEMENT);
      const publicLayer: PublicLayer<UnknownParams> = yield this.createBaseLayer<
        PublicLayer<UnknownParams>
      >(BaseLayerType.PUBLIC);
      const securityLayer: SecurityLayer<unknown, UnknownParams> = yield this.createBaseLayer<
        SecurityLayer<undefined, UnknownParams>
      >(BaseLayerType.SECURITY);

      // Create default shapers
      const mediaFieldShaper = new MediaResolverFieldShaper(persistenceLayer, mediaLayer);
      const mediaResolverDocumentShaper = new MediaResolverDocumentShaper(mediaFieldShaper);
      DEFAULT_MODULE.shaperLayer?.documentShapers.set(
        'media-resolver',
        mediaResolverDocumentShaper,
      );

      const cmsContext: CmsContext = yield this.loadCmsContext(bootstrapLayer);

      return new SapphireCms(
        platformLayer,
        bootstrapLayer,
        adminLayer,
        persistenceLayer,
        backupLayer,
        mediaLayer,
        managementLayer,
        publicLayer,
        securityLayer,
        cmsContext,
      );
    }, this);
  }

  private createBootstrapLayer(): Outcome<BootstrapLayer<UnknownParams>, BootstrapError> {
    const bootstrap = this.cmsConfig!.layers.bootstrap;
    let bootstrapLayer: Outcome<BootstrapLayer<UnknownParams>, BootstrapError>;

    if (!bootstrap) {
      bootstrapLayer = success(this.systemBootstrap);
    } else {
      // Load from named module
      const moduleName = ModuleReference.safeParse(bootstrap).module;
      const moduleFactory = this.moduleFactories.get(moduleName);
      if (!moduleFactory) {
        return failure(new BootstrapError(`Unknown module: "${moduleName}"`));
      }

      bootstrapLayer = this.getLayerFromModule<BootstrapLayer<UnknownParams>>(
        moduleFactory,
        Layers.BOOTSTRAP,
      );
    }

    return bootstrapLayer.map(
      (bootstrapLayer) =>
        new CmsBootstrapLayer(
          bootstrapLayer,
          this.cmsConfig!,
          this.loadedModules,
        ) as unknown as BootstrapLayer<UnknownParams>,
    );
  }

  private createBaseLayer<L extends Layer<UnknownParams>>(
    layerType: BaseLayerType,
  ): Outcome<L, BootstrapError> {
    const configLayer = this.cmsConfig!.layers[layerType];

    if (configLayer && configLayer != module`@default`) {
      // Load from named module
      const moduleName = ModuleReference.safeParse(configLayer).module;
      const moduleFactory = this.moduleFactories.get(moduleName);
      if (!moduleFactory) {
        return failure(new BootstrapError(`Unknown module: "${moduleName}"`));
      }

      this.usedModules.add(moduleName);

      return this.getLayerFromModule<L>(moduleFactory, layerType);
    } else {
      // Check default module for the layer
      const defaultLayer: L | undefined = DEFAULT_MODULE.getLayer<L>(layerType);
      if (defaultLayer) {
        return success(defaultLayer);
      }

      return failure(new BootstrapError(`Cannon find available ${layerType} layer`));
    }
  }

  private createBackupLayer(): Outcome<PersistenceLayer<UnknownParams>, BootstrapError> {
    const configLayer = this.cmsConfig!.layers.backup;

    if (configLayer && configLayer != module`@default`) {
      // Load from named module
      const moduleName = ModuleReference.safeParse(configLayer).module;
      const moduleFactory = this.moduleFactories.get(moduleName);
      if (!moduleFactory) {
        return failure(new BootstrapError(`Unknown module: "${moduleName}"`));
      }

      this.usedModules.add(moduleName);

      // Backup layer are just persistence layer from specified module
      return this.getLayerFromModule<PersistenceLayer<UnknownParams>>(
        moduleFactory,
        Layers.PERSISTENCE,
      );
    } else {
      // Return backup layer from default module
      return success(DEFAULT_MODULE.getLayer<PersistenceLayer<UnknownParams>>(Layers.PERSISTENCE)!);
    }
  }

  private createPluggableLayers<L extends Layer<UnknownParams>>(
    layerType: PluggableLayerType,
  ): SyncOutcome<Map<ModuleReferenceKey, L>, BootstrapError> {
    const allLayers = new Map<ModuleReferenceKey, L>();

    // Check default module for the layer
    const defaultLayer: L | undefined = DEFAULT_MODULE.getLayer<L>(layerType);
    if (defaultLayer) {
      allLayers.set(DEFAULT_MODULE_REF.key, defaultLayer);
    }

    return program(function* (): SyncProgram<Map<ModuleReferenceKey, L>, BootstrapError> {
      for (const moduleFactory of this.moduleFactories.values()) {
        if (moduleFactory.providesLayer(layerType)) {
          const ref = new ModuleReference(moduleFactory.name);
          const layer: L = yield this.getLayerFromModule<L>(moduleFactory, layerType);
          allLayers.set(ref.key, layer);
        }
      }

      return allLayers;
    }, this);
  }

  private getLayerFromModule<L extends Layer<UnknownParams>>(
    moduleFactory: ModuleFactory,
    layerType: LayerType,
  ): SyncOutcome<L, BootstrapError> {
    if (!moduleFactory.providesLayer(layerType)) {
      return failure(
        new BootstrapError(`Module ${moduleFactory.name} doesn't provide ${layerType} layer`),
      );
    }

    return Outcome.fromSupplier(
      () => moduleFactory.paramsZodSchema.parse(this.modulesConfigMap![moduleFactory.name] || {}),
      (parsingError) =>
        new BootstrapError(`Invalid configuration for module ${moduleFactory.name}`, parsingError),
    ).flatMap((parsedConfig) =>
      Outcome.fromSupplier(
        () => {
          const module = moduleFactory.instance(parsedConfig);
          return module.getLayer<L>(layerType)!;
        },
        (err) =>
          new BootstrapError(
            `Failed to get ${layerType} layer from module ${moduleFactory.name}`,
            err,
          ),
      ),
    );
  }

  private loadCmsContext(
    bootstrapLayer: BootstrapLayer<UnknownParams>,
  ): Outcome<CmsContext, BootstrapError> {
    return program(function* (): Program<CmsContext, BootstrapError> {
      // Create pluggable layers
      const contentLayers: Map<
        ModuleReferenceKey,
        ContentLayer<UnknownParams>
      > = yield this.createPluggableLayers<ContentLayer<UnknownParams>>(PluggableLayerType.CONTENT);
      const renderLayers: Map<
        ModuleReferenceKey,
        RenderLayer<UnknownParams>
      > = yield this.createPluggableLayers<RenderLayer<UnknownParams>>(PluggableLayerType.RENDER);
      const deliveryLayers: Map<
        ModuleReferenceKey,
        DeliveryLayer<UnknownParams>
      > = yield this.createPluggableLayers<DeliveryLayer<UnknownParams>>(
        PluggableLayerType.DELIVERY,
      );
      const shaperLayers: Map<
        ModuleReferenceKey,
        ShaperLayer<UnknownParams>
      > = yield this.createPluggableLayers<ShaperLayer<UnknownParams>>(PluggableLayerType.SHAPER);

      // Load schemas
      const contentSchemas: ContentSchema[] = yield bootstrapLayer.getContentSchemas();
      const presets: LoadedPreset[] = yield bootstrapLayer.getPresets();
      const pipelineSchemas: PipelineSchema[] = yield bootstrapLayer.getPipelineSchemas();
      const shaperSchemas: ShaperSchema[] = yield bootstrapLayer.getShaperSchemas();

      const loadedContentSchemas: ContentSchema[] = [...contentSchemas];

      for (const preset of presets) {
        for (const contentSchema of preset.schemas) {
          contentSchema.preset = preset.name;
          loadedContentSchemas.push(contentSchema);
        }
      }

      // Find all used pluggable modules
      CmsLoader.modulesOfPluggableLayers(
        loadedContentSchemas,
        pipelineSchemas,
        shaperSchemas,
      ).forEach((module) => this.usedModules.add(module));

      return new CmsContext(
        contentLayers,
        renderLayers,
        deliveryLayers,
        shaperLayers,
        loadedContentSchemas,
        pipelineSchemas,
        shaperSchemas,
      );
    }, this);
  }

  private static modulesOfPluggableLayers(
    contentSchemas: ContentSchema[],
    pipelineSchemas: PipelineSchema[],
    shaperSchemas: ShaperSchema[],
  ): Set<Id> {
    const modules = new Set<Id>();

    for (const contentSchema of contentSchemas) {
      CmsLoader.modulesFromContentSchema(contentSchema).forEach((module) => modules.add(module));
    }

    for (const pipelineSchema of pipelineSchemas) {
      CmsLoader.modulesFromPipelineSchema(pipelineSchema).forEach((module) => modules.add(module));
    }

    for (const shaperSchema of shaperSchemas) {
      CmsLoader.modulesFromShaperSchema(shaperSchema).forEach((module) => modules.add(module));
    }

    return modules;
  }

  private static modulesConfigToMap(modules: ModuleConfig[]): ModulesConfigMap {
    const map: ModulesConfigMap = {};

    for (const moduleConfig of modules) {
      map[moduleConfig.module] = moduleConfig.config;
    }

    return map;
  }

  private static modulesFromContentSchema(contentSchema: ContentSchema): Set<Id> {
    const modules = new Set<Id>();

    for (const field of contentSchema.fields) {
      CmsLoader.modulesFromFieldSchema(field).forEach((module) => modules.add(module));
    }

    return modules;
  }

  private static modulesFromFieldSchema(fieldSchema: FieldSchema): Set<Id> {
    const modules = new Set<Id>();

    const capabilityRef = CapabilityReference.safeParse(fieldSchema.type.name);
    if (capabilityRef.module != DEFAULT_MODULE_NAME) {
      modules.add(capabilityRef.module);
    }

    for (const subField of fieldSchema.fields) {
      CmsLoader.modulesFromFieldSchema(subField).forEach((module) => modules.add(module));
    }

    return modules;
  }

  private static modulesFromPipelineSchema(pipelineSchema: PipelineSchema): Set<Id> {
    const modules = new Set<Id>();

    const targetModuleRef = ModuleReference.safeParse(pipelineSchema.target);
    if (targetModuleRef.module != DEFAULT_MODULE_NAME) {
      modules.add(targetModuleRef.module);
    }

    const renderCapabilityRef = CapabilityReference.safeParse(pipelineSchema.render.name);
    if (renderCapabilityRef.module != DEFAULT_MODULE_NAME) {
      modules.add(renderCapabilityRef.module);
    }

    return modules;
  }

  private static modulesFromShaperSchema(shaperSchema: ShaperSchema): Set<Id> {
    const modules = new Set<Id>();

    for (const field of shaperSchema.fields) {
      for (const shaper of field.shapers) {
        const shaperCapabilityRef = CapabilityReference.safeParse(shaper.fieldShaper);
        if (shaperCapabilityRef.module != DEFAULT_MODULE_NAME) {
          modules.add(shaperCapabilityRef.module);
        }
      }
    }

    return modules;
  }
}
