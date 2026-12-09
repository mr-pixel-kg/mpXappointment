import { computed, toValue, type MaybeRefOrGetter } from 'vue';
import { useI18n, type PublicGroupInfoDto } from '#imports';

export function useGroupBookingTitle(
  group: MaybeRefOrGetter<PublicGroupInfoDto | null | undefined>,
) {
  const { t, locale } = useI18n();

  return computed(() => {
    const value = toValue(group);
    if (!value) return '';

    const customTitle = value.customTitle?.trim();
    if (value.titleMode === 'custom' && customTitle) return customTitle;

    const names = new Intl.ListFormat(locale.value, { type: 'conjunction' }).format(
      value.members.map((member) => member.name),
    );
    return t('publicBooking.group.title', { names });
  });
}
