<script setup lang="ts">
import { computed } from 'vue';
import { useRoute, RouterLink, RouterView } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { storeToRefs } from 'pinia';
import {
  Settings,
  Camera,
  Users,
  Mail,
  AlertTriangle,
  Plug,
  Tag,
  Upload,
  Download,
  KeyRound,
} from 'lucide-vue-next';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PageHeader } from '@/components/ui/page-header';
import { useOrganizationStore } from '@/stores/organization.store';

const { t } = useI18n();
const route = useRoute();
const organizationStore = useOrganizationStore();
const { currentOrganization } = storeToRefs(organizationStore);

const orgSlug = computed(() => route.params.orgSlug as string);

const tabs = [
  { value: 'general', labelKey: 'organizations.settings.general', icon: Settings },
  { value: 'logo', labelKey: 'organizations.settings.logo', icon: Camera },
  { value: 'members', labelKey: 'organizations.settings.members', icon: Users },
  { value: 'invitations', labelKey: 'organizations.settings.invitations', icon: Mail },
  { value: 'plugins', labelKey: 'organizations.settings.plugins', icon: Plug },
  {
    value: 'api-keys',
    labelKey: 'organizations.settings.apiKeys',
    icon: KeyRound,
    requiresApiKeys: true,
  },
  { value: 'tags', labelKey: 'organizations.settings.tags', icon: Tag },
  { value: 'import', labelKey: 'organizations.settings.import', icon: Upload },
  { value: 'export', labelKey: 'organizations.settings.export', icon: Download },
  { value: 'danger', labelKey: 'navigation.dangerZone', icon: AlertTriangle },
];

const visibleTabs = computed(() =>
  tabs.filter((tab) => !tab.requiresApiKeys || currentOrganization.value?.apiKeysEnabled),
);

const gridColsClass = computed(() =>
  visibleTabs.value.length === tabs.length ? 'grid-cols-10' : 'grid-cols-9',
);

const currentTab = computed(() => {
  const tab = visibleTabs.value.find((t) => route.path.endsWith(`/${t.value}`));
  return tab?.value ?? 'general';
});
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="currentOrganization?.name ?? t('organizations.settings.title')"
      :description="t('organizations.settings.description')"
    />

    <Tabs
      :model-value="currentTab"
      class="w-full"
    >
      <TabsList
        class="grid w-full lg:w-fit"
        :class="gridColsClass"
      >
        <RouterLink
          v-for="tab in visibleTabs"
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
