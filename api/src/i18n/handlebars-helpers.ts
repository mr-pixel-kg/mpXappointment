import { I18nService } from 'nestjs-i18n';

export function registerHandlebarsI18nHelpers(
  handlebars: typeof import('handlebars'),
  i18nService: I18nService,
) {
  // Register 't' helper for translations
  // Usage in templates: {{t "mail.auth.emailVerification.title"}}
  // Usage with variables: {{t "common.greetingWithName" name=user.firstName}}
  handlebars.registerHelper('t', function (key: string, options) {
    const locale = options.hash.locale || options.data.root.locale || 'en';
    const args = { ...options.hash };
    delete args.locale;

    try {
      return i18nService.translate(key, {
        lang: locale,
        args,
      });
    } catch (error) {
      console.error(`Translation error for key "${key}":`, error);
      return key;
    }
  });

  // Register 'tl' helper for translations with specific locale override
  // Usage in templates: {{tl "mail.auth.emailVerification.title" "de"}}
  handlebars.registerHelper('tl', function (key: string, locale: string) {
    try {
      return i18nService.translate(key, { lang: locale });
    } catch (error) {
      console.error(
        `Translation error for key "${key}" with locale "${locale}":`,
        error,
      );
      return key;
    }
  });

  // Register date formatting helper with locale support
  // Usage: {{formatDate date locale="de"}}
  handlebars.registerHelper(
    'formatDate',
    function (date: Date | string, options) {
      const locale = options.hash.locale || options.data.root.locale || 'en';
      const dateObj = typeof date === 'string' ? new Date(date) : date;

      if (!dateObj || isNaN(dateObj.getTime())) {
        return date;
      }

      try {
        return dateObj.toLocaleDateString(locale, {
          dateStyle: 'long',
        });
      } catch (error) {
        console.error(`Date formatting error:`, error);
        return dateObj.toLocaleDateString();
      }
    },
  );

  // Register datetime formatting helper with locale support
  // Usage: {{formatDateTime date locale="de"}}
  handlebars.registerHelper(
    'formatDateTime',
    function (date: Date | string, options) {
      const locale = options.hash.locale || options.data.root.locale || 'en';
      const dateObj = typeof date === 'string' ? new Date(date) : date;

      if (!dateObj || isNaN(dateObj.getTime())) {
        return date;
      }

      try {
        return dateObj.toLocaleString(locale, {
          dateStyle: 'long',
          timeStyle: 'short',
        });
      } catch (error) {
        console.error(`DateTime formatting error:`, error);
        return dateObj.toLocaleString();
      }
    },
  );

  // Register concat helper for string concatenation
  // Usage: {{concat str1 " " str2}}
  handlebars.registerHelper('concat', function (...args) {
    args.pop();
    return args.map((arg) => String(arg)).join('');
  });
}
