import { AbstractAdminLayer, Framework } from '../../../src';
import { Outcome, success } from 'defectless';

export class TestAdminLayer extends AbstractAdminLayer {
  public readonly framework = Framework.NONE;

  public afterPortsBound(): Outcome<void, never> {
    // DO NOTHING
    return success();
  }
}
