<script setup lang="ts">
import type { Component } from 'vue';
import { computed } from 'vue';
import { useRoute, RouterLink, type RouteLocationRaw } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { ChevronRight } from 'lucide-vue-next';
import { Collapsible, CollapsibleTrigger, CollapsibleContent } from '@/components/ui/collapsible';
import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubItem,
  SidebarMenuSubButton,
} from '@/components/ui/sidebar';

const { t } = useI18n();

export interface NavSubItem {
  title: string;
  to?: RouteLocationRaw;
  disabled?: boolean;
  exact?: boolean;
}

export interface NavItem {
  title: string;
  to?: RouteLocationRaw;
  icon?: Component;
  disabled?: boolean;
  exact?: boolean;
  isActive?: boolean;
  items?: NavSubItem[];
}

const props = defineProps<{
  items: NavItem[];
}>();

const route = useRoute();

function getRouteName(to: RouteLocationRaw | undefined): string | null {
  if (!to) return null;
  if (typeof to === 'string') return null;

  if ('name' in to && to.name) {
    return String(to.name);
  }

  return null;
}

function isRouteActive(to: RouteLocationRaw | undefined, exact?: boolean): boolean {
  if (!to) return false;

  const targetName = getRouteName(to);
  if (!targetName) return false;

  if (exact) {
    return route.name === targetName;
  }

  return route.matched.some((record) => record.name === targetName);
}

function isItemActive(item: NavItem): boolean {
  if (item.disabled) return false;

  if (item.to && isRouteActive(item.to, item.exact)) {
    return true;
  }

  if (item.items?.length) {
    return item.items.some(
      (subItem) => !subItem.disabled && isRouteActive(subItem.to, subItem.exact),
    );
  }

  return false;
}

function isSubItemActive(subItem: NavSubItem): boolean {
  if (subItem.disabled || !subItem.to) return false;
  return isRouteActive(subItem.to, subItem.exact);
}

function hasSubItems(item: NavItem): boolean {
  return Boolean(item.items?.length);
}

const processedItems = computed(() =>
  props.items.map((item) => ({
    ...item,
    target: item.to,
    active: isItemActive(item),
    hasChildren: hasSubItems(item),
  })),
);
</script>

<template>
  <SidebarGroup>
    <SidebarGroupLabel>{{ t('navigation.organization') }}</SidebarGroupLabel>

    <SidebarMenu>
      <template
        v-for="item in processedItems"
        :key="item.title"
      >
        <Collapsible
          v-if="item.hasChildren"
          as-child
          :default-open="item.active || item.isActive"
          class="group/collapsible"
        >
          <SidebarMenuItem>
            <CollapsibleTrigger as-child>
              <SidebarMenuButton
                :tooltip="item.title"
                :disabled="item.disabled"
                :class="{ 'pointer-events-none opacity-50': item.disabled }"
              >
                <component
                  :is="item.icon"
                  v-if="item.icon"
                />
                <span>{{ item.title }}</span>
                <ChevronRight
                  class="ml-auto transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90"
                />
              </SidebarMenuButton>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <SidebarMenuSub>
                <SidebarMenuSubItem
                  v-for="subItem in item.items"
                  :key="subItem.title"
                >
                  <SidebarMenuSubButton
                    v-if="subItem.disabled || !subItem.to"
                    :is-active="false"
                    class="pointer-events-none opacity-50"
                  >
                    <span>{{ subItem.title }}</span>
                  </SidebarMenuSubButton>
                  <SidebarMenuSubButton
                    v-else
                    as-child
                    :is-active="isSubItemActive(subItem)"
                  >
                    <RouterLink :to="subItem.to">
                      <span>{{ subItem.title }}</span>
                    </RouterLink>
                  </SidebarMenuSubButton>
                </SidebarMenuSubItem>
              </SidebarMenuSub>
            </CollapsibleContent>
          </SidebarMenuItem>
        </Collapsible>

        <SidebarMenuItem v-else>
          <SidebarMenuButton
            v-if="item.disabled || !item.target"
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
            <RouterLink :to="item.target">
              <component
                :is="item.icon"
                v-if="item.icon"
              />
              <span>{{ item.title }}</span>
            </RouterLink>
          </SidebarMenuButton>
        </SidebarMenuItem>
      </template>
    </SidebarMenu>
  </SidebarGroup>
</template>
