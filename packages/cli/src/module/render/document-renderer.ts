import {
  ContentType,
  Document,
  DocumentContent,
  DocumentStatus,
  ScalarValue,
} from '@sapphire-cms/core';
import chalk from 'chalk';
import { Marked } from 'marked';
// eslint-disable-next-line import/no-unresolved
import { markedTerminal } from 'marked-terminal';
import stringWidth from 'string-width';

function storeLabel(doc: Document): string {
  switch (doc.type) {
    case ContentType.SINGLETON:
      return chalk.yellow(`◆ ${doc.store}`);
    case ContentType.COLLECTION:
      return chalk.blue(`▤ ${doc.store}`);
    case ContentType.TREE:
      return chalk.green(`⑂ ${doc.store}`);
    default:
      return '';
  }
}

function statusLabel(doc: Document): string {
  switch (doc.status) {
    case DocumentStatus.DRAFT:
      return chalk.yellow('◌ DRAFT');
    case DocumentStatus.PUBLISHED:
      return chalk.green('● PUBLISHED');
    default:
      return '';
  }
}

function formatDate(value: string): string {
  return new Date(value).toISOString().slice(0, 16).replace('T', ' ');
}

function createMarkdownRenderer(width: number) {
  const marked = new Marked();

  marked.use(
    markedTerminal({
      width,
      reflowText: true,
    }),
  );

  return (markdown: string): string => marked.parse(markdown, { async: false }).trimEnd();
}

function isMarkdown(value: unknown): value is string {
  return typeof value === 'string' && value.includes('\n');
}

function renderScalarValue(value: ScalarValue | undefined): string {
  switch (typeof value) {
    case 'string':
      return chalk.white(value);
    case 'number':
      return chalk.cyan(value.toString());
    case 'boolean':
      return value ? chalk.green('☑') : chalk.gray('☐');
    default:
      return chalk.dim('—');
  }
}

export function renderDocumentContent(content: DocumentContent): string {
  const entries = Object.entries(content);
  const terminalWidth = process.stdout.columns ?? 80;

  const keyWidth = Math.max(
    0,
    ...entries.filter(([, value]) => !isMarkdown(value)).map(([key]) => stringWidth(key)),
  );

  const gap = 4;
  const indent = ' '.repeat(keyWidth + gap);
  const renderMarkdown = createMarkdownRenderer(terminalWidth);

  return entries
    .map(([key, value]) => {
      if (isMarkdown(value)) {
        return ['', chalk.gray(key), '', renderMarkdown(value), ''].join('\n');
      }

      const padding = ' '.repeat(keyWidth - stringWidth(key) + gap);

      const rendered = Array.isArray(value)
        ? value.map(renderScalarValue).join('\n')
        : renderScalarValue(value);

      return `${chalk.gray(key)}${padding}${rendered.replace(/\n/g, `\n${indent}`)}`;
    })
    .join('\n')
    .trimEnd();
}

export function renderDivider(): string {
  return chalk.dim('─'.repeat(process.stdout.columns ?? 80));
}

export function renderDocument(doc: Document): string {
  const reference = [
    storeLabel(doc),
    ...(doc.path ?? []).map((segment) => chalk.gray(segment)),
    chalk.white.bold(doc.id),
  ].join(chalk.dim('/'));

  const variant = chalk.magenta.italic(`(${doc.variant})`);

  const metadata = [
    statusLabel(doc),
    `${chalk.dim('Created:')} ${formatDate(doc.createdAt)}`,
    `${chalk.dim('Modified:')} ${formatDate(doc.lastModifiedAt)}`,
  ].join(chalk.dim(' │ '));

  const content = renderDocumentContent(doc.content);

  return [`${reference} ${variant}`, metadata, renderDivider(), content].join('\n');
}
