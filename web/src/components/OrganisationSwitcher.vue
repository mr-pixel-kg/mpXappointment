<script setup lang="ts">
import type { Component } from 'vue';

import { ChevronsUpDown, Plus } from 'lucide-vue-next';
import { ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from '@/components/ui/sidebar';
import { CreateOrganizationDialog } from '@/components/organizations';
import { useOrganizations } from '@/composables/useOrganizations';
import type { CreateOrganizationDto, OrganizationResponseDto } from '@/types';

const { t } = useI18n();

const props = defineProps<{
  organisations: {
    id?: string;
    name: string;
    logo: Component;
    plan: string;
  }[];
}>();

const emit = defineEmits<{
  organizationCreated: [organization: OrganizationResponseDto];
}>();

const { isMobile } = useSidebar();
const activeOrganisation = ref(props.organisations[0]);

const dialogOpen = ref(false);
const { createLoading, handleCreateOrganization } = useOrganizations();

const pendingSwitchOrgId = ref<string | null>(null);

watch(
  () => props.organisations,
  (newOrgs) => {
    if (newOrgs.length > 0) {
      if (pendingSwitchOrgId.value) {
        const newOrg = newOrgs.find((org) => org.id === pendingSwitchOrgId.value);
        if (newOrg) {
          activeOrganisation.value = newOrg;
          pendingSwitchOrgId.value = null;
          return;
        }
      }
      if (!activeOrganisation.value) {
        activeOrganisation.value = newOrgs[0];
      }
    }
  },
);

function openCreateDialog() {
  dialogOpen.value = true;
}

async function onCreateOrganization(data: CreateOrganizationDto) {
  const result = await handleCreateOrganization(data);
  if (result) {
    dialogOpen.value = false;
    pendingSwitchOrgId.value = result.id;
    emit('organizationCreated', result);
  }
}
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
            {{ t('organizations.label') }}
          </DropdownMenuLabel>
          <DropdownMenuItem
            v-for="organisation in organisations"
            :key="organisation.name"
            class="gap-2 p-2"
            @click="activeOrganisation = organisation"
          >
            <div class="flex size-6 items-center justify-center rounded-sm border">
              <component :is="organisation.logo" class="size-3.5 shrink-0" />
            </div>
            {{ organisation.name }}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem class="gap-2 p-2" @click="openCreateDialog">
            <div class="flex size-6 items-center justify-center rounded-md border bg-transparent">
              <Plus class="size-4" />
            </div>
            <div class="text-muted-foreground font-medium">{{ t('organizations.add') }}</div>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </SidebarMenuItem>
  </SidebarMenu>

  <CreateOrganizationDialog
    v-model:open="dialogOpen"
    :is-loading="createLoading"
    @submit="onCreateOrganization"
  />
</template>
