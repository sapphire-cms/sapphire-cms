import {
  CMS_LAYERS,
  CmsConfig,
  CmsLoader,
  ContentSchema,
  module,
  NoneSecurityLayer,
  PipelineSchema,
  SapphireCms,
  SapphireModule,
  ShaperSchema,
  StaticBootstrapLayer,
} from '../../src';
import {
  InMemoryDeliveryLayer,
  InMemoryMediaLayer,
  InMemoryPersistenceLayer,
  TestAdminLayer,
  TestManagementLayer,
  TestPlatformLayer,
  TestPublicLayer,
} from './layers';

@SapphireModule({
  name: 'test',
  params: [] as const,
  layers: {
    platform: TestPlatformLayer,
    admin: TestAdminLayer,
    management: TestManagementLayer,
    public: TestPublicLayer,
    persistence: InMemoryPersistenceLayer,
    delivery: InMemoryDeliveryLayer,
    media: InMemoryMediaLayer,
  },
})
export class TestModule {}

export class TestCMS {
  public static create(
    contentSchemas: ContentSchema[] = [],
    pipelines: PipelineSchema[] = [],
    shapers: ShaperSchema[] = [],
  ): Promise<TestCMS> {
    const cmsConfig: CmsConfig = {
      config: {
        modules: [],
      },
      layers: {
        persistence: module`@test`,
        backup: module`@test`,
        admin: module`@test`,
        management: module`@test`,
        platform: module`@test`,
        public: module`@test`,
        media: module`@test`,
      },
    };

    const staticBootstrap = new StaticBootstrapLayer(
      cmsConfig,
      [TestModule],
      contentSchemas,
      pipelines,
      shapers,
      [],
      [],
    );

    const cmsLoader = new CmsLoader(staticBootstrap);

    return new Promise<TestCMS>(async (resolve, reject) => {
      await cmsLoader
        .loadSapphireCms()
        .map((cms) => new TestCMS(cms))
        .match(
          (testCms) => resolve(testCms),
          (error) => reject(error),
          (defect) => reject(defect),
        );
    });
  }

  constructor(private readonly delegate: SapphireCms) {}

  public run(): Promise<void> {
    return new Promise<void>((resolve, reject) => {
      this.delegate.run().match(
        () => resolve(),
        (error) => reject(error),
        (defect) => reject(defect),
      );
    });
  }

  public get platform(): TestPlatformLayer {
    return this.delegate[CMS_LAYERS].platformLayer as TestPlatformLayer;
  }

  public get bootstrap(): StaticBootstrapLayer {
    return this.delegate[CMS_LAYERS].bootstrapLayer as StaticBootstrapLayer;
  }

  public get admin(): TestAdminLayer {
    return this.delegate[CMS_LAYERS].adminLayer as TestAdminLayer;
  }

  public get persistence(): InMemoryPersistenceLayer {
    return this.delegate[CMS_LAYERS].persistenceLayer as InMemoryPersistenceLayer;
  }

  public get backup(): InMemoryPersistenceLayer {
    return this.delegate[CMS_LAYERS].backupLayer as InMemoryPersistenceLayer;
  }

  public get media(): InMemoryMediaLayer {
    return this.delegate[CMS_LAYERS].mediaLayer as InMemoryMediaLayer;
  }

  public get management(): TestManagementLayer {
    return this.delegate[CMS_LAYERS].managementLayer as TestManagementLayer;
  }

  public get public(): TestPublicLayer {
    return this.delegate[CMS_LAYERS].publicLayer as TestPublicLayer;
  }

  public get security(): NoneSecurityLayer {
    return this.delegate[CMS_LAYERS].securityLayer as NoneSecurityLayer;
  }
}
