import * as path from 'path';
import { Outcome } from 'defectless';
import spawn from 'nano-spawn';
import { ProcessError } from '../../common';

export function startSapphireNode(
  invocationDir: string,
  config?: string,
  profile?: string,
): Outcome<void, ProcessError> {
  const sapphireNodePath = path.join(
    invocationDir,
    'node_modules',
    '@sapphire-cms',
    'node',
    'dist',
    'sapphire-node.js',
  );

  return Outcome.fromSupplier(
    () =>
      spawn(
        sapphireNodePath,
        [...(config ? ['--config', config] : []), ...(profile ? ['--profile', profile] : [])],
        {
          cwd: invocationDir,
          stdio: 'inherit',
        },
      ),
    (err) => new ProcessError('Failed to start sapphire-node process', err),
  ).map(() => {});
}
