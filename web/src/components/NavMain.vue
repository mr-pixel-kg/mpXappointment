<script setup lang="ts">
import type { Component } from 'vue';
import { computed } from 'vue';
import { useRoute, RouterLink, type RouteLocationRaw } from 'vue-router';
import { useI18n } from 'vue-i18n';
import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from '@/components/ui/sidebar';

const { t } = useI18n();

export interface NavItem {
  title: string;
  to?: RouteLocationRaw;
  icon?: Component;
  disabled?: boolean;
  exact?: boolean;
}

const props = defineProps<{
  items: NavItem[];
}>();

const route = useRoute();

function getItemRouteName(item: NavItem): string | null {
  if (!item.to) return null;
  if (typeof item.to === 'string') return null;

  if ('name' in item.to && item.to.name) {
    return String(item.to.name);
  }

  return null;
}

function isItemActive(item: NavItem): boolean {
  if (item.disabled || !item.to) return false;

  const targetName = getItemRouteName(item);
  if (!targetName) return false;

  const exact = item.exact === true;

  if (exact) {
    return route.name === targetName;
  }

  return route.matched.some((record) => record.name === targetName);
}

const processedItems = computed(() =>
  props.items.map((item) => ({
    ...item,
    target: item.to,
    active: isItemActive(item),
  })),
);
</script>

<template>
  <SidebarGroup>
    <SidebarGroupLabel>{{ t('navigation.organization') }}</SidebarGroupLabel>

    <SidebarMenu>
      <SidebarMenuItem v-for="item in processedItems" :key="item.title">
        <SidebarMenuButton
          v-if="item.disabled || !item.target"
          :tooltip="item.title"
          :is-active="false"
          disabled
          class="pointer-events-none opacity-50"
        >
          <component :is="item.icon" v-if="item.icon" />
          <span>{{ item.title }}</span>
        </SidebarMenuButton>

        <SidebarMenuButton v-else :tooltip="item.title" :is-active="item.active" as-child>
          <RouterLink :to="item.target">
            <component :is="item.icon" v-if="item.icon" />
            <span>{{ item.title }}</span>
          </RouterLink>
        </SidebarMenuButton>
      </SidebarMenuItem>
    </SidebarMenu>
  </SidebarGroup>
</template>
