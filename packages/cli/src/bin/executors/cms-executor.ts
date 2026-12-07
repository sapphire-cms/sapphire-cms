import * as process from 'node:process';
import * as path from 'path';
import {
  CmsConfig,
  id,
  Id,
  matchError,
  module,
  ModuleConfig,
  ModulesConfig,
  Option,
  ZCmsConfigSchema,
} from '@sapphire-cms/core';
import {
  FsError,
  loadYaml,
  printError,
  resolveYamlFile,
  rmDirectory,
  writeTextFileSafeDir,
  YamlParsingError,
} from '@sapphire-cms/node';
import { failure, Program, program } from 'defectless';
import { temporaryFile } from 'tempy';
import * as yaml from 'yaml';
import {
  Cmd,
  CmsConfigMissingError,
  CommandOptions,
  optsToArray,
  ProcessError,
} from '../../common';
import { startSapphireNode } from '../shared';

export type Args = {
  cmd: Cmd;
  args?: string[];
  opts?: CommandOptions;
};

function findModuleConfig(modulesConfig: ModulesConfig, moduleName: Id): ModuleConfig {
  for (const moduleConfig of modulesConfig.modules) {
    if (moduleConfig.module === moduleName) {
      return moduleConfig;
    }
  }

  const newModuleConfig: ModuleConfig = {
    module: moduleName,
    config: {},
  };

  modulesConfig.modules.push(newModuleConfig);

  return newModuleConfig;
}

export function cmsExecutor(invocationDir: string, cliArgs: Args): Promise<void> {
  const cliConfig = {
    cmd: cliArgs.cmd,
    args: cliArgs.args,
    opts: cliArgs.opts ? optsToArray(cliArgs.opts) : [],
    credential: cliArgs.opts?.credential,
    editor: cliArgs.opts?.editor,
  };

  let configFilename: string;
  if (cliArgs.opts?.config) {
    configFilename = path.resolve(invocationDir, cliArgs.opts.config);
  } else if (cliArgs.opts?.profile) {
    configFilename = path.resolve(
      invocationDir,
      `./sapphire-cms.config.${cliArgs.opts?.profile}.yaml`,
    );
  } else {
    configFilename = path.resolve(invocationDir, './sapphire-cms.config.yaml');
  }

  const tmpConfigFile = temporaryFile({ name: 'sapphire-cms.config.yaml' });

  return program(function* (): Program<
    void,
    FsError | YamlParsingError | ProcessError | CmsConfigMissingError
  > {
    const configFilenameOption: Option<string> = yield resolveYamlFile(configFilename);

    if (Option.isNone(configFilenameOption)) {
      return failure(new CmsConfigMissingError(`Missing CMS config file ${configFilename}`));
    }

    const cmsConfigFile = configFilenameOption.value;

    const cmsConfig: CmsConfig = yield loadYaml(cmsConfigFile, ZCmsConfigSchema);

    const cliModuleConfig = findModuleConfig(cmsConfig.config, id`cli`);
    Object.assign(cliModuleConfig.config, cliConfig);

    const tmpCmsConfig: CmsConfig = {
      extends: cmsConfigFile,
      config: {
        modules: [cliModuleConfig],
      },
      layers: {
        admin: module`@cli`,
        management: module`@cli`,
        public: module`@default`,
      },
    };

    // Write tmp config file
    yield writeTextFileSafeDir(tmpConfigFile, yaml.stringify(tmpCmsConfig));

    return startSapphireNode(invocationDir, tmpConfigFile);
  })
    .finally(() => rmDirectory(path.dirname(tmpConfigFile), true))
    .match(
      () => {},
      (err) => {
        matchError(err, {
          CmsConfigMissingError: (missingConfigError) => {
            console.warn(missingConfigError.message);
          },
          _: (err) => {
            printError(err);
            process.exit(1);
          },
        });
      },
      (defect) => {
        printError(defect);
        process.exit(1);
      },
    );
}
