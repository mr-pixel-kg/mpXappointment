const de = import.meta.glob('../../../../changelogs/de/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
});

const en = import.meta.glob('../../../../changelogs/en/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
});

export const changelogsByLocale: Record<string, Record<string, string>> = {
  de: de as Record<string, string>,
  en: en as Record<string, string>,
};
