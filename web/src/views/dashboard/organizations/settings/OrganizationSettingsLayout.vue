<script setup lang="ts">
import { computed } from 'vue';
import { useRoute, RouterLink, RouterView } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { storeToRefs } from 'pinia';
import { Settings, Camera, Users, Mail, AlertTriangle } from 'lucide-vue-next';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useOrganizationStore } from '@/stores/organization.store';

const { t } = useI18n();
const route = useRoute();
const organizationStore = useOrganizationStore();
const { currentOrganization, isOwner } = storeToRefs(organizationStore);

const orgSlug = computed(() => route.params.orgSlug as string);

const allTabs = [
  { value: 'general', labelKey: 'organizations.settings.general', icon: Settings },
  { value: 'logo', labelKey: 'organizations.settings.logo', icon: Camera },
  { value: 'members', labelKey: 'organizations.settings.members', icon: Users },
  { value: 'invitations', labelKey: 'organizations.settings.invitations', icon: Mail },
  { value: 'danger', labelKey: 'navigation.dangerZone', icon: AlertTriangle, ownerOnly: true },
];

const tabs = computed(() => allTabs.filter((tab) => !tab.ownerOnly || isOwner.value));

const currentTab = computed(() => {
  const tab = tabs.value.find((t) => route.path.endsWith(`/${t.value}`));
  return tab?.value ?? 'general';
});

const gridColsClass = computed(() => {
  const count = tabs.value.length;
  return count === 5 ? 'grid-cols-5' : 'grid-cols-4';
});
</script>

<template>
  <div class="space-y-6">
    <div>
      <h1 class="text-3xl font-bold tracking-tight">
        {{ currentOrganization?.name ?? t('organizations.settings.title') }}
      </h1>
      <p class="text-muted-foreground">{{ t('organizations.settings.description') }}</p>
    </div>

    <Tabs :model-value="currentTab" class="w-full">
      <TabsList :class="['grid w-full lg:w-fit', gridColsClass]">
        <RouterLink
          v-for="tab in tabs"
          :key="tab.value"
          :to="{ name: `organization-settings-${tab.value}`, params: { orgSlug: orgSlug } }"
        >
          <TabsTrigger
            :value="tab.value"
            :class="[
              'w-full gap-2',
              tab.value === 'danger' &&
                'text-destructive data-[state=active]:text-destructive data-[state=active]:bg-destructive/10 hover:text-destructive hover:bg-destructive/5',
            ]"
          >
            <component :is="tab.icon" class="h-4 w-4" />
            <span class="hidden sm:inline">{{ t(tab.labelKey) }}</span>
          </TabsTrigger>
        </RouterLink>
      </TabsList>
    </Tabs>

    <RouterView />
  </div>
</template>
