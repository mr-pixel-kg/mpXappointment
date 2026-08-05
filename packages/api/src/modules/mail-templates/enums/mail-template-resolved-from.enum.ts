export const MailTemplateResolvedFrom = {
  LANGUAGE: 'language',
  SHARED: 'shared',
  DEFAULT: 'default',
} as const;

export type MailTemplateResolvedFrom =
  (typeof MailTemplateResolvedFrom)[keyof typeof MailTemplateResolvedFrom];
