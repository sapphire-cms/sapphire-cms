export type CommandOptions = {
  profile?: string;
  credential?: string;
  config?: string;
  [key: string]: string | number | boolean | undefined;
};

export enum Cmd {
  /** Info */
  info_show = 'info:show',

  /** Packages. */
  package_install = 'package:install',
  package_remove = 'package:remove',

  /** Schemas. */
  list_schemas = 'schema:list',

  /** Documents. */
  document_list = 'document:list',
  document_print = 'document:print',
  document_create = 'document:create',
  document_edit = 'document:edit',
  document_ref_edit = 'document:ref-edit',
  document_delete = 'document:delete',
  document_publish = 'document:publish',

  /** Media. */
  media_create = 'media:create',

  /** CMS management */
  cms_backup = 'cms:backup',
  cms_restore = 'cms:restore',
}
