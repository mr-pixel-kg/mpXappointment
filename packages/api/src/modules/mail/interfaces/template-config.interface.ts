import type { FunctionComponent } from 'react';

import type { MailTemplateType } from '../../mail-templates/enums/mail-template-type.enum';

export interface TemplateVariables {
  translations: Record<string, unknown>;
  data: Record<string, unknown>;
}

export type ScalarVariableType = 'string' | 'number' | 'boolean';

export type VariableSchemaNode = ScalarVariableType | VariableSchemaObject | [VariableSchemaNode];

export interface VariableSchemaObject {
  [key: string]: VariableSchemaNode;
}

export interface TemplateVariableSchema {
  translations: VariableSchemaObject;
  data: VariableSchemaObject;
}

export type TranslationResolver = (key: string, args?: Record<string, unknown>) => unknown;

export interface TemplateConfig {
  type: MailTemplateType;
  component: FunctionComponent<Record<string, unknown>>;
  i18nKey: string;
  defaultBody: string;
  variables: TemplateVariableSchema;
  previewProps: Record<string, unknown>;
  previewArgs: Record<string, unknown>;
  previewData: Record<string, unknown>;
  buildPreviewTranslations?(
    resolve: TranslationResolver,
    footer: Record<string, unknown>,
  ): Record<string, unknown>;
  buildVariables(
    translations: Record<string, unknown>,
    dataProps: Record<string, unknown>,
  ): TemplateVariables;
}

export function buildPreviewTranslations(
  config: TemplateConfig,
  translate: (key: string, args: Record<string, unknown>) => unknown,
  args: Record<string, unknown>,
): Record<string, unknown> {
  const resolve: TranslationResolver = (key, extra) => translate(key, { ...args, ...extra });
  const footer = resolve('mail.footer') as Record<string, unknown>;

  if (config.buildPreviewTranslations) {
    return config.buildPreviewTranslations(resolve, footer);
  }

  const {
    subject: _subject,
    subjectPending: _subjectPending,
    ...rest
  } = resolve(config.i18nKey) as Record<string, unknown>;

  return { ...rest, footer };
}

export function defaultBuildVariables(
  translations: Record<string, unknown>,
  dataProps: Record<string, unknown>,
): TemplateVariables {
  const t = { ...translations };
  delete t.footer;
  return { translations: t, data: dataProps };
}
