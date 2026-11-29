import chalk from 'chalk';

export function logo(version: string): string {
  const c1 = chalk.hex('#67e8f9');
  const c2 = chalk.hex('#38bdf8');
  const c3 = chalk.hex('#0284c7');
  const c4 = chalk.hex('#2563eb');
  const c5 = chalk.hex('#1e40af');
  const c6 = chalk.hex('#1e3a8a');

  return [
    `    ${c3('◢◣')}${c2('◥◤')}${c1('◢◣')}`,
    `   ${c4('◣◥')}${c3('◤◢')}${c1('◣◥')}${c2('◤◢')}   ${c2.bold('SAPPHIRE CMS')}`,
    `   ${c6('◤◢')}${c5('◣◥')}${c4('◤◢')}${c3('◣◥')}   ${chalk.gray(`v${version}`)}`,
    `    ${c6('◥◤')}${c5('◢◣')}${c3('◥◤')}`,
  ].join('\n');
}
