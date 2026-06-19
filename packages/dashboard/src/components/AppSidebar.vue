<script setup lang="ts">
import type { SidebarProps } from '@/components/ui/sidebar';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { storeToRefs } from 'pinia';
import { Settings, Home, Calendars, ClipboardList } from 'lucide-vue-next';
import NavMain, { type NavItem, type NavSubItem } from '@/components/NavMain.vue';
import NavAdmin from '@/components/NavAdmin.vue';
import NavUser from '@/components/NavUser.vue';
import OrganizationSwitcher from '@/components/OrganizationSwitcher.vue';
import { Sidebar, SidebarContent, SidebarFooter, SidebarHeader } from '@/components/ui/sidebar';
import { useOrganizationStore } from '@/stores/organization.store';
import { useAuthStore } from '@/stores/auth.store';

const { t } = useI18n();
const organizationStore = useOrganizationStore();
const authStore = useAuthStore();
const { currentOrganization, currentOrganizationSlug, organizations } =
  storeToRefs(organizationStore);

const isGlobalAdmin = computed(() => authStore.user?.role === 'admin');

const props = withDefaults(defineProps<SidebarProps>(), {
  variant: 'inset',
  collapsible: 'icon',
});

const hasOrganizations = computed(() => organizations.value.length > 0);
const hasCurrentOrg = computed(() => !!currentOrganizationSlug.value);
const settingsSubItems = computed<NavSubItem[]>(() => {
  if (!hasCurrentOrg.value) return [];
  const orgSlug = currentOrganizationSlug.value;
  const items: NavSubItem[] = [
    {
      title: t('organizations.settings.general'),
      to: { name: 'organization-settings-general', params: { orgSlug } },
    },
    {
      title: t('organizations.settings.logo'),
      to: { name: 'organization-settings-logo', params: { orgSlug } },
    },
    {
      title: t('organizations.settings.members'),
      to: { name: 'organization-settings-members', params: { orgSlug } },
    },
    {
      title: t('organizations.settings.invitations'),
      to: { name: 'organization-settings-invitations', params: { orgSlug } },
    },
    {
      title: t('organizations.settings.plugins'),
      to: { name: 'organization-settings-plugins', params: { orgSlug } },
    },
  ];

  if (currentOrganization.value?.apiKeysEnabled) {
    items.push({
      title: t('organizations.settings.apiKeys'),
      to: { name: 'organization-settings-api-keys', params: { orgSlug } },
    });
  }

  items.push(
    {
      title: t('organizations.settings.tags'),
      to: { name: 'organization-settings-tags', params: { orgSlug } },
    },
    {
      title: t('organizations.settings.import'),
      to: { name: 'organization-settings-import', params: { orgSlug } },
    },
    {
      title: t('organizations.settings.export'),
      to: { name: 'organization-settings-export', params: { orgSlug } },
    },
  );

  return items;
});

const navMain = computed<NavItem[]>(() => [
  {
    title: t('navigation.dashboard'),
    to: hasCurrentOrg.value
      ? {
          name: 'organization-dashboard',
          params: { orgSlug: currentOrganizationSlug.value },
        }
      : undefined,
    icon: Home,
    disabled: !hasOrganizations.value,
  },
  {
    title: t('navigation.calendars'),
    to: hasCurrentOrg.value
      ? {
          name: 'calendars',
          params: { orgSlug: currentOrganizationSlug.value },
        }
      : undefined,
    icon: Calendars,
    disabled: !hasCurrentOrg.value,
  },
  {
    title: t('navigation.forms'),
    to: hasCurrentOrg.value
      ? {
          name: 'forms',
          params: { orgSlug: currentOrganizationSlug.value },
        }
      : undefined,
    icon: ClipboardList,
    disabled: !hasCurrentOrg.value,
  },
  {
    title: t('organizations.settings.title'),
    icon: Settings,
    disabled: !hasCurrentOrg.value,
    items: settingsSubItems.value,
  },
]);
</script>

<template>
  <Sidebar v-bind="props">
    <SidebarHeader>
      <OrganizationSwitcher />
    </SidebarHeader>
    <SidebarContent>
      <NavMain :items="navMain" />
      <NavAdmin v-if="isGlobalAdmin" />
    </SidebarContent>
    <SidebarFooter>
      <NavUser />
    </SidebarFooter>
  </Sidebar>
</template>
