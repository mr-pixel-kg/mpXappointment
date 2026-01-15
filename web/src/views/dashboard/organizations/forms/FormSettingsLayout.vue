<script setup lang="ts">
import { computed, onMounted, watch } from 'vue';
import { useRoute, RouterLink, RouterView } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { storeToRefs } from 'pinia';
import { Settings, Users, Hammer } from 'lucide-vue-next';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PageHeader } from '@/components/ui/page-header';
import { useFormStore } from '@/stores/form.store';

const { t } = useI18n();
const route = useRoute();
const formStore = useFormStore();
const { currentForm, isLoading } = storeToRefs(formStore);

const orgSlug = computed(() => route.params.orgSlug as string);
const formSlug = computed(() => route.params.formSlug as string);

const tabs = [
  { value: 'general', labelKey: 'forms.settings.tabs.general', icon: Settings },
  { value: 'builder', labelKey: 'forms.settings.tabs.builder', icon: Hammer },
  { value: 'members', labelKey: 'forms.settings.tabs.members', icon: Users },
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
    <PageHeader
      :title="currentForm?.name ?? t('forms.settings.title')"
      :description="t('forms.settings.description')"
    />

    <Tabs :model-value="currentTab" class="w-full">
      <TabsList class="grid w-full grid-cols-3 lg:w-fit">
        <RouterLink
          v-for="tab in tabs"
          :key="tab.value"
          :to="{
            name: `form-settings-${tab.value}`,
            params: { orgSlug: orgSlug, formSlug: formSlug },
          }"
        >
          <TabsTrigger :value="tab.value" class="w-full gap-2">
            <component :is="tab.icon" class="h-4 w-4" />
            <span class="hidden sm:inline">{{ t(tab.labelKey) }}</span>
          </TabsTrigger>
        </RouterLink>
      </TabsList>
    </Tabs>

    <RouterView v-if="!isLoading && currentForm" />
    <div v-else-if="isLoading" class="space-y-6">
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
    </div>
  </div>
</template>
