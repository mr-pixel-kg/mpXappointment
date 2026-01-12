<script setup lang="ts">
import type { Component } from 'vue';
import { useRoute, RouterLink } from 'vue-router';
import { useI18n } from 'vue-i18n';
import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from '@/components/ui/sidebar';

const { t } = useI18n();

defineProps<{
  items: {
    title: string;
    url: string;
    icon?: Component;
    isActive?: boolean;
    disabled?: boolean;
  }[];
}>();

const route = useRoute();

const isActive = (url: string) => {
  return route.path === url || route.path.startsWith(url + '/');
};
</script>

<template>
  <SidebarGroup>
    <SidebarGroupLabel>{{ t('navigation.dashboard') }}</SidebarGroupLabel>
    <SidebarMenu>
      <SidebarMenuItem v-for="item in items" :key="item.title">
        <SidebarMenuButton
          :tooltip="item.title"
          :is-active="!item.disabled && isActive(item.url)"
          :disabled="item.disabled"
          as-child
        >
          <RouterLink :to="item.disabled ? '#' : item.url">
            <component :is="item.icon" v-if="item.icon" />
            <span>{{ item.title }}</span>
          </RouterLink>
        </SidebarMenuButton>
      </SidebarMenuItem>
    </SidebarMenu>
  </SidebarGroup>
</template>
