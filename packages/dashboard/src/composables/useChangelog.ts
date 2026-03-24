import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { changelogsByLocale } from '@/data/changelogs';
import { parseAllChangelogs } from '@/lib/changelog-parser';

export function useChangelog() {
  const { locale } = useI18n();

  const entries = computed(() => {
    const localeFiles = changelogsByLocale[locale.value] ?? changelogsByLocale['de'];
    return parseAllChangelogs(localeFiles);
  });

  const hasEntries = computed(() => entries.value.length > 0);

  return { entries, hasEntries };
}
