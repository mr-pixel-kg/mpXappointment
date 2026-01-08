<script setup lang="ts">
import type { Component } from 'vue';

import { ChevronsUpDown, Plus } from 'lucide-vue-next';
import { ref } from 'vue';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from '@/components/ui/sidebar';

const props = defineProps<{
  organisations: {
    name: string;
    logo: Component;
    plan: string;
  }[];
}>();

const { isMobile } = useSidebar();
const activeOrganisation = ref(props.organisations[0]);
</script>

<template>
  <SidebarMenu>
    <SidebarMenuItem>
      <DropdownMenu>
        <DropdownMenuTrigger as-child>
          <SidebarMenuButton
            size="lg"
            class="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
          >
            <div
              class="bg-sidebar-primary text-sidebar-primary-foreground flex aspect-square size-8 items-center justify-center rounded-lg"
            >
              <component :is="activeOrganisation?.logo" class="size-4" />
            </div>
            <div class="grid flex-1 text-left text-sm leading-tight">
              <span class="truncate font-medium">
                {{ activeOrganisation?.name }}
              </span>
              <span class="truncate text-xs">{{ activeOrganisation?.plan }}</span>
            </div>
            <ChevronsUpDown class="ml-auto" />
          </SidebarMenuButton>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          class="w-[--reka-dropdown-menu-trigger-width] min-w-56 rounded-lg"
          align="start"
          :side="isMobile ? 'bottom' : 'right'"
          :side-offset="24"
        >
          <DropdownMenuLabel class="text-muted-foreground text-xs">
            Organisations
          </DropdownMenuLabel>
          <DropdownMenuItem
            v-for="(organisation, index) in organisations"
            :key="organisation.name"
            class="gap-2 p-2"
            @click="activeOrganisation = organisation"
          >
            <div class="flex size-6 items-center justify-center rounded-sm border">
              <component :is="organisation.logo" class="size-3.5 shrink-0" />
            </div>
            {{ organisation.name }}
            <DropdownMenuShortcut>⌘{{ index + 1 }}</DropdownMenuShortcut>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem class="gap-2 p-2">
            <div class="flex size-6 items-center justify-center rounded-md border bg-transparent">
              <Plus class="size-4" />
            </div>
            <div class="text-muted-foreground font-medium">Add organisation</div>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </SidebarMenuItem>
  </SidebarMenu>
</template>
