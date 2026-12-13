import { AbstractManagementLayer, Framework } from '../../../src';
import { Outcome, success } from 'defectless';

export class TestManagementLayer extends AbstractManagementLayer {
  public readonly framework = Framework.NONE;

  public afterPortsBound(): Outcome<void, never> {
    // DO NOTHING
    return success();
  }
}
