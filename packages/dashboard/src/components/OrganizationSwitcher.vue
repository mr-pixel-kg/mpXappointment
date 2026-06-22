<script setup lang="ts">
import { ref, onMounted, computed } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { storeToRefs } from 'pinia';
import { ChevronsUpDown, Plus, Building2 } from 'lucide-vue-next';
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
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { AddOrganizationDialog } from '@/components/organizations';
import { useOrganizationStore } from '@/stores/organization.store';
import type { OrganizationResponseDto, MemberResponseDto } from '@/types';

const { t } = useI18n();
const router = useRouter();

const organizationStore = useOrganizationStore();
const { organizations, currentOrganization } = storeToRefs(organizationStore);

const { isMobile } = useSidebar();
const dialogOpen = ref(false);

onMounted(async () => {
  if (!organizationStore.isInitialized) {
    await organizationStore.initialize();
  }

  if (currentOrganization.value) return;

  const persistedId = organizationStore.lastSelectedOrgId;
  const persistedOrg = persistedId
    ? organizations.value.find((o) => o.id === persistedId)
    : undefined;
  const fallbackOrg = persistedOrg ?? organizations.value[0];

  if (fallbackOrg) {
    await organizationStore.setCurrentById(fallbackOrg.id);
  }
});

const hasOrganizations = computed(() => organizations.value.length > 0);

const activeOrgInitials = computed(() => {
  return currentOrganization.value?.name?.[0]?.toUpperCase() ?? 'O';
});

const displayName = computed(() => {
  if (currentOrganization.value) {
    return currentOrganization.value.name;
  }
  if (!hasOrganizations.value) {
    return t('organizations.noOrganization');
  }
  return t('common.status.loading');
});

function getOrgInitials(name: string): string {
  return name?.[0]?.toUpperCase() ?? 'O';
}

async function selectOrganization(orgId: string) {
  await organizationStore.switchOrganization(orgId);
}

function openCreateDialog() {
  dialogOpen.value = true;
}

async function onOrganizationCreated(organization: OrganizationResponseDto) {
  await organizationStore.refreshOrganizations();
  await organizationStore.setCurrentById(organization.id);
  await router.push({
    name: 'organization-settings-general',
    params: { orgSlug: organization.slug },
  });
}

async function onOrganizationJoined(membership: MemberResponseDto) {
  await organizationStore.refreshOrganizations();
  await organizationStore.setCurrentById(membership.organizationId);
  const orgSlug = organizationStore.getSlugFromId(membership.organizationId);
  if (orgSlug) {
    await router.push({
      name: 'organization-dashboard',
      params: { orgSlug },
    });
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
            <Avatar class="size-8 rounded-lg">
              <AvatarImage
                :src="currentOrganization?.logo?.url ?? ''"
                :alt="currentOrganization?.name ?? ''"
              />
              <AvatarFallback class="rounded-lg">
                <Building2
                  v-if="!currentOrganization"
                  class="size-4"
                />
                <span v-else>{{ activeOrgInitials }}</span>
              </AvatarFallback>
            </Avatar>
            <div class="grid flex-1 text-left text-sm leading-tight">
              <span class="truncate font-medium">
                {{ displayName }}
              </span>
              <span
                v-if="hasOrganizations"
                class="text-muted-foreground truncate text-xs"
              >
                {{
                  currentOrganization?.paid
                    ? t('organizations.plan.paid')
                    : t('organizations.plan.free')
                }}
              </span>
              <span
                v-else
                class="text-muted-foreground truncate text-xs"
              >
                {{ t('organizations.createFirst') }}
              </span>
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
            v-for="org in organizations"
            :key="org.id"
            class="gap-2 p-2"
            :class="{ 'bg-accent': currentOrganization?.id === org.id }"
            @click="selectOrganization(org.id)"
          >
            <Avatar
              :key="org.logo?.url ?? 'fallback'"
              class="size-6 rounded-sm border"
            >
              <AvatarImage
                :src="org.logo?.url ?? ''"
                :alt="org.name"
              />
              <AvatarFallback class="rounded-sm text-xs">
                {{ getOrgInitials(org.name) }}
              </AvatarFallback>
            </Avatar>
            {{ org.name }}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            class="gap-2 p-2"
            @click="openCreateDialog"
          >
            <div class="flex size-6 items-center justify-center rounded-md border bg-transparent">
              <Plus class="size-4" />
            </div>
            <div class="text-muted-foreground font-medium">
              {{ t('organizations.add') }}
            </div>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </SidebarMenuItem>
  </SidebarMenu>

  <AddOrganizationDialog
    v-model:open="dialogOpen"
    @created="onOrganizationCreated"
    @joined="onOrganizationJoined"
  />
</template>
