import * as path from 'path';
import chmod from '@mnrendra/rollup-plugin-chmod';
import alias from '@rollup/plugin-alias';
import commonjs from '@rollup/plugin-commonjs';
import json from '@rollup/plugin-json';
import resolve from '@rollup/plugin-node-resolve';
import terser from '@rollup/plugin-terser';
import typescript from '@rollup/plugin-typescript';
import { OuterError } from '@sapphire-cms/core';
import { getPathWithoutExtension } from '@sapphire-cms/node';
import { Outcome, Program, program } from 'defectless';
import ora from 'ora';
import { ModuleFormat, OutputPluginOption, rollup, RollupBuild, RollupOptions } from 'rollup';
import { visualizer } from 'rollup-plugin-visualizer';
import { AotResolvedParams } from './aot-module-params';

const extensions = {
  esm: 'js',
  cjs: 'cjs',
};

export class BundleError extends OuterError {
  public readonly _tag = 'BundleError';

  constructor(cause?: unknown) {
    super('Failed to bundle CMS', cause);
  }
}

export class Bundler {
  private readonly outputFilePrefix: string;
  private readonly buildOptions: RollupOptions;

  constructor(
    private readonly nodeModulesFolder: string,
    private readonly outputDir: string,
    private readonly entryFile: string,
    private readonly tsconfigFile: string,
    private readonly exclude: string[],
    private readonly params: AotResolvedParams,
  ) {
    this.outputFilePrefix = path.basename(getPathWithoutExtension(entryFile));

    this.buildOptions = {
      input: this.entryFile,
      logLevel: 'silent',
      plugins: [
        alias({
          entries: [
            {
              find: '@sapphire-cms/bundle',
              replacement: path.resolve(this.outputDir, 'static-bootstrap'),
            },
          ],
        }),
        commonjs(),
        resolve({
          modulePaths: [this.nodeModulesFolder],
          preferBuiltins: false,
          exportConditions: ['node', 'default'],
          dedupe: [
            'defectless',
            '@tsed/common',
            '@tsed/di',
            '@tsed/platform-params',
            '@tsed/platform-multer',
          ],
        }),
        typescript({
          tsconfig: this.tsconfigFile,
          noEmitOnError: true,
          declaration: false,
        }),
        json(),
        chmod({
          mode: '755',
        }),
      ],
      external: this.exclude,
    };
  }

  public buildAll(): Outcome<void, BundleError> {
    const terserPlugin = terser({
      format: {
        comments: false,
      },
    });

    const spinner = ora({
      text: 'Preparing Sapphire CMS build...',
      color: 'cyan',
    }).start();

    return Bundler.createRollup(this.buildOptions).flatMap((build) =>
      program(function* (): Program<void, BundleError> {
        for (const format of this.params.formats) {
          const ext = extensions[format];

          const visualizerPlugin = visualizer({
            filename: path.join(this.outputDir, `${this.outputFilePrefix}.${ext}.html`),
            template: 'treemap',
            gzipSize: true,
            brotliSize: true,
          });

          spinner.succeed('Sapphire CMS build prepared');
          spinner.start(`Bundling Sapphire CMS in ${format.toUpperCase()} format...`);
          const outputFile = path.join(this.outputDir, `${this.outputFilePrefix}.${ext}`);
          yield Bundler.write(build, outputFile, format, [visualizerPlugin]);
          spinner.succeed(`Sapphire CMS bundle ${outputFile} successfully created`);

          if (this.params.minify) {
            spinner.start(`Bundling Sapphire CMS in minified ${format.toUpperCase()} format...`);
            const minOutputFile = path.join(this.outputDir, `${this.outputFilePrefix}.min.${ext}`);
            yield Bundler.write(build, minOutputFile, format, [terserPlugin]);
            spinner.succeed(`Sapphire CMS bundle ${minOutputFile} successfully created`);
          }
        }
      }, this).finally(() => {
        spinner.stop();
        return Bundler.closeBuild(build);
      }),
    );
  }

  private static write(
    build: RollupBuild,
    filename: string,
    format: ModuleFormat,
    plugins: OutputPluginOption[] = [],
  ): Outcome<void, BundleError> {
    return Outcome.fromSupplier(
      () =>
        build.write({
          file: filename,
          format,
          banner: '#!/usr/bin/env node',
          sourcemap: true,
          inlineDynamicImports: true,
          plugins,
        }),
      (err) => new BundleError(err),
    ).map(() => {});
  }

  private static createRollup(options: RollupOptions): Outcome<RollupBuild, BundleError> {
    return Outcome.fromSupplier(
      () => rollup(options),
      (err) => new BundleError(err),
    );
  }

  private static closeBuild(build: RollupBuild): Outcome<void, BundleError> {
    return Outcome.fromSupplier(
      () => build.close(),
      (err) => new BundleError(err),
    );
  }
}
