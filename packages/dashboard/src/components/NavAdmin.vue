<script setup lang="ts">
import { computed } from 'vue';
import { useRoute, RouterLink } from 'vue-router';
import { useI18n } from 'vue-i18n';
import {
  LayoutDashboard,
  Users,
  Building2,
  ScrollText,
  Calendar,
  FileText,
  HardDrive,
  ServerCog,
} from 'lucide-vue-next';
import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from '@/components/ui/sidebar';

const { t } = useI18n();
const route = useRoute();

const navItems = computed(() => [
  {
    title: t('admin.navigation.overview'),
    to: { name: 'admin-overview' },
    icon: LayoutDashboard,
  },
  {
    title: t('admin.navigation.users'),
    to: { name: 'admin-users' },
    icon: Users,
  },
  {
    title: t('admin.navigation.organizations'),
    to: { name: 'admin-organizations' },
    icon: Building2,
  },
  {
    title: t('admin.navigation.calendars'),
    to: { name: 'admin-calendars' },
    icon: Calendar,
  },
  {
    title: t('admin.navigation.forms'),
    to: { name: 'admin-forms' },
    icon: FileText,
  },
  {
    title: t('admin.navigation.auditLogs'),
    to: { name: 'admin-audit' },
    icon: ScrollText,
  },
  {
    title: t('admin.navigation.storage'),
    to: { name: 'admin-storage' },
    icon: HardDrive,
  },
  {
    title: t('admin.navigation.bookingRegistry'),
    to: { name: 'admin-booking-registry' },
    icon: ServerCog,
  },
]);

function isActive(routeName: string): boolean {
  return route.matched.some((record) => record.name === routeName);
}
</script>

<template>
  <SidebarGroup>
    <SidebarGroupLabel>{{ t('admin.navigation.title') }}</SidebarGroupLabel>

    <SidebarMenu>
      <SidebarMenuItem
        v-for="item in navItems"
        :key="item.title"
      >
        <SidebarMenuButton
          :tooltip="item.title"
          :is-active="isActive(String(item.to.name))"
          as-child
        >
          <RouterLink :to="item.to">
            <component :is="item.icon" />
            <span>{{ item.title }}</span>
          </RouterLink>
        </SidebarMenuButton>
      </SidebarMenuItem>
    </SidebarMenu>
  </SidebarGroup>
</template>
