import { Throwable } from '@sapphire-cms/core';
import chalk from 'chalk';

export function printError(error: unknown): void {
  console.error(renderError(error));
}

export function renderError(error: unknown, depth = 0): string {
  const indent = '  '.repeat(depth);
  const prefix = depth === 0 ? chalk.red('✖ ') : chalk.dim('└─ ');

  const bodyIndent = indent + '  ';

  if (Array.isArray(error)) {
    return error.map((err) => renderError(err, depth)).join('\n');
  }

  if (!(error instanceof Error) && !(error instanceof Throwable)) {
    return indent + prefix + String(error);
  }

  const name = error instanceof Throwable ? error._tag : error.name;

  const title = depth === 0 ? chalk.bold.red(name) : chalk.bold.yellow(name);

  const lines = [
    indent + prefix + title,
    ...error.message.split('\n').map((line) => bodyIndent + chalk.white(line)),
  ];

  if (error.cause != null) {
    lines.push(bodyIndent + chalk.dim('│'), renderError(error.cause, depth + 1));
  } else if (error instanceof Error && error.stack) {
    const stack = error.stack
      .split('\n')
      .filter((line) => line.trimStart().startsWith('at '))
      .map((line) => bodyIndent + chalk.dim(line.trimStart()));

    if (stack.length > 0) {
      lines.push('', ...stack);
    }
  }

  return lines.join('\n');
}
