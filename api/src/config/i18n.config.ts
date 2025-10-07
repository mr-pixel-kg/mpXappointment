import { registerAs } from '@nestjs/config';
import { AcceptLanguageResolver, HeaderResolver } from 'nestjs-i18n';
import { join } from 'path';

export interface I18nConfig {
  fallbackLanguage: string;
  loaderOptions: {
    path: string;
    watch: boolean;
  };
}

export default registerAs('i18n', (): I18nConfig => {
  return {
    fallbackLanguage: 'en',
    loaderOptions: {
      path: join(__dirname, '..', 'i18n', 'translations'),
      watch: true,
    },
  };
});

export const i18nResolvers = [
  new HeaderResolver(['x-locale']),
  AcceptLanguageResolver,
];
