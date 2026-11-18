<script setup lang="ts">
import type { Component } from 'vue';
import { computed } from 'vue';
import { useRoute, RouterLink, type RouteLocationRaw } from 'vue-router';
import {
  SidebarGroup,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from '@/components/ui/sidebar';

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

function isRouteActive(to: RouteLocationRaw | undefined, exact?: boolean): boolean {
  if (!to || typeof to === 'string' || !('name' in to) || !to.name) return false;
  const targetName = String(to.name);
  if (exact) return route.name === targetName;
  return route.matched.some((record) => record.name === targetName);
}

const processedItems = computed(() =>
  props.items.map((item) => ({
    ...item,
    active: !item.disabled && isRouteActive(item.to, item.exact),
  })),
);
</script>

<template>
  <SidebarGroup>
    <SidebarMenu>
      <SidebarMenuItem
        v-for="item in processedItems"
        :key="item.title"
      >
        <SidebarMenuButton
          v-if="item.disabled || !item.to"
          :tooltip="item.title"
          :is-active="false"
          disabled
          class="pointer-events-none opacity-50"
        >
          <component
            :is="item.icon"
            v-if="item.icon"
          />
          <span>{{ item.title }}</span>
        </SidebarMenuButton>

        <SidebarMenuButton
          v-else
          :tooltip="item.title"
          :is-active="item.active"
          as-child
        >
          <RouterLink :to="item.to">
            <component
              :is="item.icon"
              v-if="item.icon"
            />
            <span>{{ item.title }}</span>
          </RouterLink>
        </SidebarMenuButton>
      </SidebarMenuItem>
    </SidebarMenu>
  </SidebarGroup>
</template>
