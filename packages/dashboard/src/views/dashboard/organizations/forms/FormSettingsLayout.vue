<script setup lang="ts">
import { computed, onMounted, watch } from 'vue';
import { useRoute, RouterLink, RouterView } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { storeToRefs } from 'pinia';
import { Settings, Users, Hammer, Mail } from 'lucide-vue-next';
import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PageHeader } from '@/components/ui/page-header';
import { BackButton } from '@/components/ui/back-button';
import { readReturnState, resolveBackTarget } from '@/composables/useReturnNavigation';
import { useFormStore } from '@/stores/form.store';

const { t } = useI18n();
const route = useRoute();
const formStore = useFormStore();
const { currentForm, isLoading } = storeToRefs(formStore);

const orgSlug = computed(() => route.params.orgSlug as string);
const formSlug = computed(() => route.params.formSlug as string);

const origin = readReturnState();
const originState = origin
  ? { returnTo: origin.returnTo, returnParams: origin.returnParams }
  : undefined;
const backTarget = computed(() =>
  resolveBackTarget(origin, { name: 'organization-forms', params: { orgSlug: orgSlug.value } }),
);

const tabs = [
  { value: 'general', labelKey: 'forms.settings.tabs.general', icon: Settings },
  { value: 'builder', labelKey: 'forms.settings.tabs.builder', icon: Hammer },
  { value: 'members', labelKey: 'forms.settings.tabs.members', icon: Users },
  { value: 'emails', labelKey: 'forms.settings.tabs.emails', icon: Mail },
];

const currentTab = computed(() => {
  const tab = tabs.find((t) => route.path.endsWith(`/${t.value}`));
  return tab?.value ?? 'general';
});

async function loadForm() {
  if (formSlug.value) {
    await formStore.setCurrentBySlug(formSlug.value);
  }
}

onMounted(() => {
  loadForm();
});

watch(formSlug, () => {
  loadForm();
});
</script>

<template>
  <div class="space-y-6">
    <div class="flex items-center gap-4">
      <BackButton :to="backTarget" />
      <PageHeader
        :title="currentForm?.name ?? t('forms.settings.title')"
        :description="t('forms.settings.description')"
      />
    </div>

    <Tabs
      :model-value="currentTab"
      class="w-full"
    >
      <TabsList class="grid w-full grid-cols-4 lg:w-fit">
        <RouterLink
          v-for="tab in tabs"
          :key="tab.value"
          :to="{
            name: `form-settings-${tab.value}`,
            params: { orgSlug: orgSlug, formSlug: formSlug },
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

    <RouterView v-if="!isLoading && currentForm" />
    <div
      v-else-if="isLoading && currentTab === 'general'"
      class="space-y-6"
    >
      <Card>
        <CardHeader>
          <Skeleton class="h-6 w-40" />
          <Skeleton class="h-4 w-64" />
        </CardHeader>
        <CardContent class="space-y-6">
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
            <Skeleton class="h-4 w-16" />
            <Skeleton class="h-10 w-60" />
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
        </CardContent>
      </Card>
      <Card class="border-destructive/50">
        <CardHeader>
          <Skeleton class="h-6 w-32" />
        </CardHeader>
        <CardContent>
          <div class="border-destructive/50 bg-destructive/5 space-y-4 rounded-lg border p-4">
            <Skeleton class="h-4 w-3/4" />
            <Skeleton class="h-10 w-36" />
          </div>
        </CardContent>
      </Card>
    </div>
    <div
      v-else-if="isLoading && currentTab === 'builder'"
      class="space-y-6"
    >
      <Card
        class="flex flex-col"
        style="min-height: calc(100vh - 280px)"
      >
        <CardHeader>
          <Skeleton class="h-6 w-36" />
          <Skeleton class="h-4 w-72" />
        </CardHeader>
        <CardContent class="flex-1 space-y-4">
          <div class="flex items-center justify-between">
            <Skeleton class="h-10 w-48" />
            <Skeleton class="h-10 w-32" />
          </div>
          <div class="bg-border h-px w-full" />
          <div
            class="flex gap-4"
            style="min-height: 300px"
          >
            <div class="w-1/3 space-y-3">
              <Skeleton class="h-12 w-full" />
              <Skeleton class="h-12 w-full" />
              <Skeleton class="h-12 w-full" />
              <Skeleton class="h-12 w-full" />
            </div>
            <div class="bg-border w-px" />
            <div class="flex-1 space-y-4">
              <Skeleton class="h-6 w-40" />
              <Skeleton class="h-4 w-64" />
              <div class="space-y-3">
                <Skeleton class="h-12 w-full" />
                <Skeleton class="h-12 w-full" />
                <Skeleton class="h-12 w-full" />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
    <div
      v-else-if="isLoading && currentTab === 'members'"
      class="space-y-6"
    >
      <Card>
        <CardHeader>
          <Skeleton class="h-6 w-28" />
          <Skeleton class="h-4 w-56" />
        </CardHeader>
        <CardContent class="space-y-4">
          <div class="flex items-center justify-between gap-4">
            <Skeleton class="h-10 w-full max-w-sm" />
            <Skeleton class="h-10 w-36" />
          </div>
          <div class="rounded-md border">
            <div class="flex items-center gap-4 border-b px-4 py-3">
              <Skeleton class="h-4 w-24" />
              <Skeleton class="h-4 w-20" />
              <Skeleton class="h-4 w-28" />
              <Skeleton class="h-4 w-16" />
              <Skeleton class="ml-auto h-4 w-8" />
            </div>
            <div
              v-for="i in 5"
              :key="i"
              class="flex items-center gap-4 border-b px-4 py-3 last:border-b-0"
            >
              <Skeleton class="h-8 w-8 shrink-0 rounded-full" />
              <Skeleton class="h-4 w-24" />
              <Skeleton class="h-4 w-20" />
              <Skeleton class="h-4 w-32" />
              <Skeleton class="h-5 w-16 rounded-full" />
              <Skeleton class="ml-auto h-8 w-8" />
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
    <div
      v-else-if="isLoading"
      class="space-y-6"
    >
      <Card>
        <CardHeader>
          <Skeleton class="h-6 w-40" />
          <Skeleton class="h-4 w-64" />
        </CardHeader>
        <CardContent class="space-y-4">
          <Skeleton class="h-10 w-full" />
          <Skeleton class="h-10 w-full" />
          <Skeleton class="h-10 w-full" />
        </CardContent>
      </Card>
    </div>
  </div>
</template>
