import { success } from 'defectless';
import { inject, Lifecycle, scoped } from 'tsyringe';
import * as packageJson from '../../package.json';
import { DI_TOKENS } from '../kernel';
import { AdminLayer, BootstrapLayer, SecurityLayer } from '../layers';
import { SecureAdminLayer } from './secure-admin.layer';

@scoped(Lifecycle.ContainerScoped)
export class AdminService {
  constructor(
    @inject(SecureAdminLayer) private readonly adminLayer: AdminLayer,
    @inject(DI_TOKENS.BootstrapLayer) private readonly bootstrapLayer: BootstrapLayer,
    @inject(DI_TOKENS.SecurityLayer) private readonly securityLayer: SecurityLayer<unknown>,
  ) {
    this.adminLayer.$publicInfo.accept(() =>
      success({
        version: packageJson.version,
        authentication: {
          method: this.securityLayer.authenticationMethod,
        },
      }),
    );

    this.adminLayer.packages.$installPackages.accept((packageNames) => {
      return this.bootstrapLayer.installPackages(packageNames);
    });

    this.adminLayer.packages.$removePackages.accept((packageNames) => {
      return this.bootstrapLayer.removePackages(packageNames);
    });
  }
}
