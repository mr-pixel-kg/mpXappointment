import { createI18n } from "vue-i18n";

import de from "./locales/de.json";
import en from "./locales/en.json";

export type MessageSchema = typeof de;

const i18n = createI18n<[MessageSchema], "de" | "en">({
  legacy: false,
  locale: "de",
  fallbackLocale: "en",
  messages: {
    de,
    en,
  },
  datetimeFormats: {
    de: {
      short: {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      },
      long: {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      },
      time: {
        hour: "2-digit",
        minute: "2-digit",
      },
      datetime: {
        weekday: "short",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      },
    },
    en: {
      short: {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      },
      long: {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      },
      time: {
        hour: "2-digit",
        minute: "2-digit",
      },
      datetime: {
        weekday: "short",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      },
    },
  },
});

export default i18n;
