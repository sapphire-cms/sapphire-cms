import { AbstractPublicLayer, Framework } from '../../../src';
import { Outcome, success } from 'defectless';

export class TestPublicLayer extends AbstractPublicLayer {
  public readonly framework = Framework.NONE;

  public afterPortsBound(): Outcome<void, never> {
    // DO NOTHING
    return success();
  }
}
