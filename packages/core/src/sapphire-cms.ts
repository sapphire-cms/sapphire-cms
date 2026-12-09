import { failure, Outcome, Program, program } from 'defectless';
import { container, InjectionToken } from 'tsyringe';
import { UnknownParams, concatErrors } from './common';
import {
  AfterInitAware,
  AfterPortsBoundAware,
  BeforeDestroyAware,
  CmsInitializationError,
  DI_TOKENS,
  Framework,
  HttpLayer,
  isAfterInitAware,
  isAfterPortsBoundAware,
  isBeforeDestroyAware,
  isHttpLayer,
  Layer,
  PlatformError,
  PortError,
} from './kernel';
import {
  AdminLayer,
  BootstrapLayer,
  ManagementLayer,
  MediaLayer,
  PersistenceLayer,
  PlatformLayer,
  PublicLayer,
  SecurityLayer,
} from './layers';
import {
  AdminService,
  CmsContext,
  ContentService,
  SecureAdminLayer,
  DocumentValidationService,
  RenderService,
  BackupService,
  MediaService,
  PublicService,
  ContentMapService,
} from './services';

const serviceTokens: InjectionToken<unknown>[] = [
  CmsContext,
  RenderService,
  DocumentValidationService,
  ContentService,
  AdminService,
  BackupService,
  MediaService,
  PublicService,
  ContentMapService,
];

export class SapphireCms {
  private readonly allLayers: Layer<UnknownParams>[];

  constructor(
    public readonly platformLayer: PlatformLayer<UnknownParams>,
    public readonly bootstrapLayer: BootstrapLayer<UnknownParams>,
    adminLayer: AdminLayer<UnknownParams>,
    persistenceLayer: PersistenceLayer<UnknownParams>,
    backupLayer: PersistenceLayer<UnknownParams>,
    mediaLayer: MediaLayer<UnknownParams>,
    managementLayer: ManagementLayer<UnknownParams>,
    publicLayer: PublicLayer<UnknownParams>,
    securityLayer: SecurityLayer<unknown, UnknownParams>,
    cmsContext: CmsContext,
  ) {
    this.allLayers = [
      bootstrapLayer,
      persistenceLayer,
      backupLayer,
      mediaLayer,
      adminLayer,
      managementLayer,
      publicLayer,
      platformLayer,
      securityLayer,
      ...cmsContext.contentLayers.values(),
      ...cmsContext.renderLayers.values(),
      ...cmsContext.deliveryLayers.values(),
    ];

    // Register layers in DI container for injection
    container.register(DI_TOKENS.BootstrapLayer, { useValue: bootstrapLayer });
    container.register(DI_TOKENS.PersistenceLayer, { useValue: persistenceLayer });
    container.register(DI_TOKENS.BackupLayer, { useValue: backupLayer });
    container.register(DI_TOKENS.MediaLayer, { useValue: mediaLayer });
    container.register(DI_TOKENS.AdminLayer, { useValue: adminLayer });
    container.register(DI_TOKENS.ManagementLayer, { useValue: managementLayer });
    container.register(DI_TOKENS.PlatformLayer, { useValue: platformLayer });
    container.register(DI_TOKENS.SecurityLayer, { useValue: securityLayer });
    container.register(DI_TOKENS.PublicLayer, { useValue: publicLayer });

    container.register(CmsContext, { useValue: cmsContext });
  }

  public run(): Outcome<void, CmsInitializationError | PlatformError | PortError> {
    return program(function* (): Program<void, CmsInitializationError | PlatformError | PortError> {
      // Add Http layers as controllers to platform
      yield this.setControllers();

      // Add static web modules to platform
      yield this.setWebModules();

      // Run after init hooks on layers
      yield this.runAfterInitHooks();

      // Force service instantiation and port binding
      yield this.instantiateServices();

      // Bind all ports from layers
      yield this.runAfterPortsBoundHooks();

      // Start platform
      yield this.platformLayer.start();

      const adminLayer = container.resolve(SecureAdminLayer);
      return this.listenOnHaltEvent(adminLayer);
    }, this);
  }

  /**
   * Add Http layers as controllers to platform.
   */
  private setControllers(): Outcome<void, CmsInitializationError> {
    return program(function* (): Program<void, CmsInitializationError> {
      for (const [key, token] of Object.entries(DI_TOKENS)) {
        const layer = container.resolve(token);
        if (isHttpLayer(layer)) {
          if (SapphireCms.isHttpLayerCompatible(layer, this.platformLayer)) {
            if (layer.framework != Framework.NONE) {
              this.platformLayer.addRestController(layer);
            }
          } else {
            const reason = `${key} is incompatible with platform.
            ${key} uses HTTP framework ${layer.framework}.
            Platforms supports frameworks: ${this.platformLayer.supportedFrameworks.join(', ')}.`;
            yield failure(new CmsInitializationError(reason));
          }
        }
      }
    }, this);
  }

  private setWebModules(): Outcome<void, CmsInitializationError> {
    return this.bootstrapLayer
      .getWebModules()
      .map((webModules) => {
        webModules.forEach((webModule) => this.platformLayer.addWebModule(webModule));
      })
      .mapFailure((error) => new CmsInitializationError('Failed to set Web Modules.', error));
  }

  private runAfterInitHooks(): Outcome<void, CmsInitializationError> {
    const tasks = this.allLayers
      .filter(isAfterInitAware)
      .map((layer) => (layer as AfterInitAware).afterInit());

    return Outcome.all(tasks)
      .map(() => {})
      .mapFailure((errors) => concatErrors(errors, CmsInitializationError));
  }

  private runAfterPortsBoundHooks(): Outcome<void, CmsInitializationError> {
    const tasks = this.allLayers
      .filter(isAfterPortsBoundAware)
      .map((layer) => (layer as AfterPortsBoundAware).afterPortsBound());

    return Outcome.all(tasks)
      .map(() => {})
      .mapFailure((errors) => concatErrors(errors, CmsInitializationError));
  }

  private instantiateServices(): Outcome<void, CmsInitializationError> {
    const tasks = serviceTokens
      .map((token) => container.resolve(token))
      .filter(isAfterInitAware)
      .map((service) => service.afterInit());

    return Outcome.all(tasks)
      .map(() => {})
      .mapFailure((errors) => concatErrors(errors, CmsInitializationError));
  }

  private listenOnHaltEvent(adminLayer: AdminLayer): Outcome<void, PortError> {
    return adminLayer.haltPort.accept(() => {
      // Run before destroy hooks
      const beforeDestroyOutcomes = this.allLayers
        .filter(isBeforeDestroyAware)
        .map((layer) => (layer as BeforeDestroyAware).beforeDestroy())
        .map((promise) =>
          Outcome.fromSupplier(
            () => promise,
            (err) => new CmsInitializationError('beforeDestroy method failed', err),
          ),
        );

      return Outcome.all(beforeDestroyOutcomes)
        .map(() => undefined)
        .finally(() =>
          Outcome.fromSupplier(
            () => this.platformLayer.halt(),
            (err) => new PlatformError('Failed to halt platform', err),
          ),
        )
        .mapFailure(() => undefined as never);
    });
  }

  private static isHttpLayerCompatible(
    httpLayer: HttpLayer,
    platform: PlatformLayer<UnknownParams>,
  ): boolean {
    if (httpLayer.framework === Framework.NONE) {
      return true;
    }

    return platform.supportedFrameworks.includes(httpLayer.framework);
  }
}
