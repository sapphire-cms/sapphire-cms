import process from 'node:process';
import { ContentType, DEFAULT_MODULE_NAME, HydratedContentSchema } from '@sapphire-cms/core';
import chalk from 'chalk';
import Table from 'cli-table3';
import stringWidth from 'string-width';

function typeLabel(schema: HydratedContentSchema): string {
  switch (schema.type) {
    case ContentType.SINGLETON:
      return chalk.yellow('◆ singleton');
    case ContentType.COLLECTION:
      return chalk.blue('▤ collection');
    case ContentType.TREE:
      return chalk.green('⑂ tree');
    default:
      return '';
  }
}

function schemaReference(schema: HydratedContentSchema): string {
  return schema.ref.module != DEFAULT_MODULE_NAME
    ? `${chalk.magenta(`@${schema.ref.module}/`)}${chalk.bold(schema.ref.capability)}`
    : chalk.bold(schema.ref.capability);
}

function schemasTable(schemas: HydratedContentSchema[]): string {
  const terminalWidth = process.stdout.columns || 80;

  const rows = schemas.map((schema) => {
    return [
      schemaReference(schema),
      chalk.cyan(schema.store),
      typeLabel(schema),
      schema.description ?? '',
    ];
  });

  const headers = ['Schema', 'Store', 'Type', 'Description'];

  const columnWidth = (index: number): number =>
    Math.max(stringWidth(headers[index]), ...rows.map((row) => stringWidth(row[index]))) + 2;

  const schemaWidth = columnWidth(0);
  const storeWidth = columnWidth(1);
  const typeWidth = columnWidth(2);

  const descriptionWidth = terminalWidth - schemaWidth - storeWidth - typeWidth - 5;

  const table = new Table({
    head: headers.map((header) => chalk.cyan.bold(header)),
    colWidths: [schemaWidth, storeWidth, typeWidth, Math.max(13, descriptionWidth)],
    wordWrap: true,
    wrapOnWordBoundary: true,
    style: {
      head: [],
      border: ['gray'],
      compact: true,
    },
  });

  table.push(...rows);

  return table.toString();
}

function summary(schemas: HydratedContentSchema[]): string {
  const count = (type: ContentType) => schemas.filter((schema) => schema.type === type).length;

  return [
    chalk.bold(`${schemas.length} schemas`),
    chalk.yellow(`◆ ${count(ContentType.SINGLETON)} singletons`),
    chalk.blue(`▤ ${count(ContentType.COLLECTION)} collections`),
    chalk.green(`⑂ ${count(ContentType.TREE)} trees`),
  ].join(chalk.dim(' · '));
}

export function renderContentSchemas(schemas: HydratedContentSchema[]): string {
  return [schemasTable(schemas), summary(schemas)].join('\n');
}
