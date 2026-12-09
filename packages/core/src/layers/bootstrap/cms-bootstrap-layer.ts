import { success, Outcome } from 'defectless';
import { UnknownParams } from '../../common';
import { BootstrapError } from '../../kernel';
import { CmsConfig, ContentSchema, PipelineSchema, ShaperSchema, WebModule } from '../../model';
import { BootstrapLayer, LoadedPreset } from './bootstrap.layer';
import { SapphireModuleClass } from './bootstrap.types';

export class CmsBootstrapLayer implements BootstrapLayer {
  constructor(
    private readonly delegate: BootstrapLayer<UnknownParams>,
    private readonly cmsConfig: CmsConfig,
    private readonly loadedModules: SapphireModuleClass[],
  ) {}

  public getCmsConfig(): Outcome<CmsConfig, BootstrapError> {
    return success(this.cmsConfig);
  }

  public loadModules(): Outcome<SapphireModuleClass[], BootstrapError> {
    return success(this.loadedModules);
  }

  public getContentSchemas(): Outcome<ContentSchema[], BootstrapError> {
    return this.delegate.getContentSchemas();
  }

  public getPipelineSchemas(): Outcome<PipelineSchema[], BootstrapError> {
    return this.delegate.getPipelineSchemas();
  }

  public getShaperSchemas(): Outcome<ShaperSchema[], BootstrapError> {
    return this.delegate.getShaperSchemas();
  }

  public getWebModules(): Outcome<WebModule[], BootstrapError> {
    return this.delegate.getWebModules();
  }

  public getPresets(): Outcome<LoadedPreset[], BootstrapError> {
    return this.delegate.getPresets();
  }

  public installPackages(packageNames: string[]): Outcome<void, BootstrapError> {
    return this.delegate.installPackages(packageNames);
  }

  public removePackages(packageNames: string[]): Outcome<void, BootstrapError> {
    return this.delegate.removePackages(packageNames);
  }
}
