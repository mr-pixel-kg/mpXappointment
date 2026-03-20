<script setup lang="ts">
import { computed } from 'vue';
import { useRoute, RouterLink, RouterView } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { User, Camera, Palette, Lock, AlertTriangle, Monitor } from 'lucide-vue-next';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PageHeader } from '@/components/ui/page-header';

const { t } = useI18n();
const route = useRoute();

const tabs = [
  { value: 'profile', labelKey: 'navigation.profile', icon: User },
  { value: 'avatar', labelKey: 'navigation.avatar', icon: Camera },
  { value: 'appearance', labelKey: 'navigation.appearance', icon: Palette },
  { value: 'security', labelKey: 'navigation.security', icon: Lock },
  { value: 'sessions', labelKey: 'navigation.sessions', icon: Monitor },
  { value: 'danger', labelKey: 'navigation.dangerZone', icon: AlertTriangle },
];

const currentTab = computed(() => {
  const tab = tabs.find((t) => route.path.endsWith(`/${t.value}`));
  return tab?.value ?? 'profile';
});
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('settings.title')"
      :description="t('settings.description')"
    />

    <Tabs
      :model-value="currentTab"
      class="w-full"
    >
      <TabsList class="grid w-full grid-cols-6 lg:w-fit">
        <RouterLink
          v-for="tab in tabs"
          :key="tab.value"
          :to="{ name: `settings-${tab.value}` }"
        >
          <TabsTrigger
            :value="tab.value"
            :class="[
              'w-full gap-2',
              tab.value === 'danger' &&
                'text-destructive data-[state=active]:text-destructive data-[state=active]:bg-destructive/10 hover:text-destructive hover:bg-destructive/5',
            ]"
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

    <RouterView />
  </div>
</template>
