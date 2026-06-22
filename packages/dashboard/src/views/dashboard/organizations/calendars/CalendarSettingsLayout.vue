<script setup lang="ts">
import { computed, onMounted, watch } from 'vue';
import { useRoute, RouterLink, RouterView } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { storeToRefs } from 'pinia';
import { Settings, Clock, Users, FileText, CalendarDays, Plug } from 'lucide-vue-next';
import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PageHeader } from '@/components/ui/page-header';
import { BackButton } from '@/components/ui/back-button';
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

const tabs = [
  { value: 'general', labelKey: 'calendars.settings.tabs.general', icon: Settings },
  { value: 'availability', labelKey: 'calendars.settings.tabs.availability', icon: Clock },
  { value: 'appointments', labelKey: 'calendars.settings.tabs.appointments', icon: CalendarDays },
  { value: 'members', labelKey: 'calendars.settings.tabs.members', icon: Users },
  { value: 'forms', labelKey: 'calendars.settings.tabs.forms', icon: FileText },
  { value: 'plugins', labelKey: 'calendars.settings.tabs.plugins', icon: Plug },
];

const currentTab = computed(() => {
  const tab = tabs.find((t) => route.path.endsWith(`/${t.value}`));
  return tab?.value ?? 'general';
});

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
      <PageHeader
        :title="currentCalendar?.name ?? t('calendars.settings.title')"
        :description="t('calendars.settings.description')"
      />
    </div>

    <Tabs
      :model-value="currentTab"
      class="w-full"
    >
      <TabsList class="grid w-full grid-cols-6 lg:w-fit">
        <RouterLink
          v-for="tab in tabs"
          :key="tab.value"
          :to="{
            name: `calendar-settings-${tab.value}`,
            params: { orgSlug: orgSlug, calendarSlug: calendarSlug },
            state: originState,
          }"
        >
          <TabsTrigger
            :value="tab.value"
            class="w-full gap-2"
          >
            <component
              :is="tab.icon"
              class="h-4 w-4"
            />
            <span class="hidden sm:inline">{{ t(tab.labelKey) }}</span>
          </TabsTrigger>
        </RouterLink>
      </TabsList>
    </Tabs>

    <RouterView v-if="!isLoading && currentCalendar" />
    <div
      v-else-if="isLoading"
      class="space-y-6"
    >
      <Card>
        <CardHeader>
          <Skeleton class="h-6 w-32" />
          <Skeleton class="mt-1 h-4 w-64" />
        </CardHeader>
        <CardContent>
          <div class="flex items-center gap-6">
            <Skeleton class="h-24 w-24 rounded-[20%]" />
            <div class="flex flex-col gap-3">
              <div class="flex gap-2">
                <Skeleton class="h-9 w-28" />
                <Skeleton class="h-9 w-24" />
              </div>
              <Skeleton class="h-4 w-48" />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <Skeleton class="h-6 w-40" />
          <Skeleton class="mt-1 h-4 w-72" />
        </CardHeader>
        <CardContent>
          <div class="flex flex-col gap-6">
            <div class="space-y-2">
              <Skeleton class="h-4 w-16" />
              <Skeleton class="h-10 w-full" />
              <Skeleton class="h-4 w-48" />
            </div>
            <div class="space-y-2">
              <Skeleton class="h-4 w-12" />
              <Skeleton class="h-10 w-full" />
              <Skeleton class="h-4 w-64" />
            </div>
            <div class="space-y-2">
              <Skeleton class="h-4 w-20" />
              <Skeleton class="h-24 w-full" />
              <Skeleton class="h-4 w-56" />
            </div>
            <div class="space-y-2">
              <Skeleton class="h-4 w-12" />
              <div class="flex flex-wrap gap-2">
                <Skeleton
                  v-for="i in 10"
                  :key="i"
                  class="h-8 w-8 rounded-full"
                />
              </div>
              <Skeleton class="h-4 w-40" />
            </div>
            <div class="space-y-2">
              <Skeleton class="h-4 w-16" />
              <Skeleton class="h-10 w-60" />
              <Skeleton class="h-4 w-52" />
            </div>
            <div class="space-y-2">
              <Skeleton class="h-4 w-16" />
              <div class="flex flex-col gap-2 sm:flex-row sm:items-center">
                <Skeleton class="h-10 w-full sm:w-72" />
                <Skeleton class="h-9 w-32" />
              </div>
              <Skeleton class="h-4 w-52" />
            </div>
            <div class="flex items-center justify-between rounded-lg border p-4">
              <div class="space-y-1">
                <Skeleton class="h-5 w-32" />
                <Skeleton class="h-4 w-48" />
              </div>
              <Skeleton class="h-5 w-9 rounded-full" />
            </div>
            <Skeleton class="h-10 w-32" />
          </div>
        </CardContent>
      </Card>

      <Card class="border-destructive/50">
        <CardHeader>
          <Skeleton class="h-6 w-28" />
        </CardHeader>
        <CardContent>
          <div class="space-y-4">
            <div
              class="border-destructive/50 bg-destructive/5 flex items-start gap-4 rounded-lg border p-4"
            >
              <Skeleton class="h-5 w-5 shrink-0" />
              <div class="flex-1 space-y-1">
                <Skeleton class="h-5 w-24" />
                <Skeleton class="h-4 w-full max-w-md" />
              </div>
            </div>
            <Skeleton class="h-10 w-36" />
          </div>
        </CardContent>
      </Card>
    </div>
  </div>
</template>
