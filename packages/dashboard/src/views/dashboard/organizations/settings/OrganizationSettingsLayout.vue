<script setup lang="ts">
import { computed } from 'vue';
import type { Component } from 'vue';
import { useRoute, RouterView } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { storeToRefs } from 'pinia';
import { Database, KeyRound, Mail, Plug, Settings, Tag, Users } from 'lucide-vue-next';
import { PageHeader } from '@/components/ui/page-header';
import { SettingsNav } from '@/components/settings-nav';
import { useOrganizationStore } from '@/stores/organization.store';

const { t } = useI18n();
const route = useRoute();
const organizationStore = useOrganizationStore();
const { currentOrganization } = storeToRefs(organizationStore);

const orgSlug = computed(() => route.params.orgSlug as string);

const navItems = computed(() => {
  const tabs: { value: string; labelKey: string; icon: Component }[] = [
    { value: 'general', labelKey: 'organizations.settings.general', icon: Settings },
    { value: 'members', labelKey: 'organizations.settings.members', icon: Users },
    { value: 'invitations', labelKey: 'organizations.settings.invitations', icon: Mail },
    { value: 'plugins', labelKey: 'organizations.settings.plugins', icon: Plug },
  ];
  if (currentOrganization.value?.apiKeysEnabled) {
    tabs.push({ value: 'api-keys', labelKey: 'organizations.settings.apiKeys', icon: KeyRound });
  }
  tabs.push(
    { value: 'tags', labelKey: 'organizations.settings.tags', icon: Tag },
    { value: 'data', labelKey: 'organizations.settings.data', icon: Database },
  );
  return tabs.map((tab) => ({
    label: t(tab.labelKey),
    icon: tab.icon,
    to: { name: `organization-settings-${tab.value}`, params: { orgSlug: orgSlug.value } },
  }));
});
</script>

<template>
  <div class="space-y-6">
    <PageHeader :title="currentOrganization?.name ?? t('organizations.settings.title')" />
    <SettingsNav :items="navItems" />
    <RouterView />
  </div>
</template>
