<script setup lang="ts">
import { computed, onMounted, watch } from 'vue';
import { useRoute, RouterView } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { storeToRefs } from 'pinia';
import { CalendarDays, Clock, FileText, Plug, Settings, Users } from 'lucide-vue-next';
import { PageHeader } from '@/components/ui/page-header';
import { BackButton } from '@/components/ui/back-button';
import { SettingsNav, SettingsSkeleton } from '@/components/settings-nav';
import { readReturnState, resolveBackTarget } from '@/composables/useReturnNavigation';
import { useCalendarStore } from '@/stores/calendar.store';

const { t } = useI18n();
const route = useRoute();
const calendarStore = useCalendarStore();
const { currentCalendar, isLoading } = storeToRefs(calendarStore);

const orgSlug = computed(() => route.params.orgSlug as string);
const calendarSlug = computed(() => route.params.calendarSlug as string);

const origin = readReturnState();
const originState = origin
  ? { returnTo: origin.returnTo, returnParams: origin.returnParams }
  : undefined;
const backTarget = computed(() =>
  resolveBackTarget(origin, {
    name: 'organization-calendars',
    params: { orgSlug: orgSlug.value },
  }),
);

const tabIcons = {
  general: Settings,
  availability: Clock,
  appointments: CalendarDays,
  members: Users,
  forms: FileText,
  plugins: Plug,
};

const navItems = computed(() =>
  (['general', 'availability', 'appointments', 'members', 'forms', 'plugins'] as const).map(
    (tab) => ({
      label: t(`calendars.settings.tabs.${tab}`),
      icon: tabIcons[tab],
      to: {
        name: `calendar-settings-${tab}`,
        params: { orgSlug: orgSlug.value, calendarSlug: calendarSlug.value },
        state: originState,
      },
    }),
  ),
);

async function loadCalendar() {
  if (calendarSlug.value) {
    await calendarStore.setCurrentBySlug(calendarSlug.value);
  }
}

onMounted(() => {
  loadCalendar();
});

watch(calendarSlug, () => {
  loadCalendar();
});
</script>

<template>
  <div class="space-y-6">
    <div class="flex items-center gap-4">
      <BackButton :to="backTarget" />
      <PageHeader :title="currentCalendar?.name ?? t('calendars.settings.title')" />
    </div>

    <SettingsNav :items="navItems" />

    <RouterView v-if="!isLoading && currentCalendar" />
    <SettingsSkeleton v-else-if="isLoading" />
  </div>
</template>
