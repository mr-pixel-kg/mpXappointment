import type { IOptions } from 'sanitize-html';

export const SUPPORTED_TEMPLATE_LANGUAGES = ['de', 'en'] as const;

export type SupportedTemplateLanguage = (typeof SUPPORTED_TEMPLATE_LANGUAGES)[number];

export const DEFAULT_TEMPLATE_LANGUAGE: SupportedTemplateLanguage = 'de';

export const MAX_TEMPLATE_SIZE = 51_200;
export const MAX_SUBJECT_LENGTH = 500;
export const PARSE_LIMIT = 100_000;
export const MEMORY_LIMIT = 10_000_000;
export const RENDER_LIMIT_MS = 2_000;

export const ALLOWED_HTML_TAGS = [
  'p',
  'br',
  'hr',
  'div',
  'span',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'strong',
  'b',
  'em',
  'i',
  'u',
  's',
  'ul',
  'ol',
  'li',
  'table',
  'thead',
  'tbody',
  'tr',
  'td',
  'th',
  'a',
  'img',
  'blockquote',
  'pre',
  'code',
];

export const SANITIZE_OPTIONS: IOptions = {
  allowedTags: ALLOWED_HTML_TAGS,
  allowedAttributes: {
    '*': ['style', 'class', 'align', 'width', 'height'],
    a: ['href', 'target', 'rel'],
    img: ['src', 'alt', 'title'],
    table: ['cellpadding', 'cellspacing', 'border', 'role'],
    td: ['colspan', 'rowspan', 'valign'],
    th: ['colspan', 'rowspan', 'valign'],
  },
  allowedSchemes: ['http', 'https', 'mailto'],
  allowedSchemesAppliedToAttributes: ['href', 'src'],
  allowProtocolRelative: false,
  disallowedTagsMode: 'discard',
  enforceHtmlBoundary: false,
};
