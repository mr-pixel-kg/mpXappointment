<script setup lang="ts">
import { onMounted, ref, watch } from "vue";
import { ChevronsUpDown, Plus } from "lucide-vue-next";

import { useOrganizationStore } from "@/stores/organization.store";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import CreateOrganizationModal from "@/components/modules/organization/CreateOrganizationModal.vue";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

const { isMobile } = useSidebar();
const organizationStore = useOrganizationStore();

const dialogOpen = ref(false);
function openDialog() {
  dialogOpen.value = true;
}

onMounted(() => {
  organizationStore.loadOrganizations();
});

watch(
  () => organizationStore.currentOrganization,
  async (org) => {
    if (!org) return;
    const orgId = org.id;
    if (orgId !== organizationStore.currentOrgId) {
      await organizationStore.switchOrganization(orgId);
    }
  },
);

async function onCreated() {
  await organizationStore.loadOrganizations();
  dialogOpen.value = false;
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
            <Avatar
              :key="organizationStore.currentOrganization?.id"
              class="h-8 w-8 border-1 rounded-lg"
            >
              <template v-if="organizationStore.currentOrganization">
                <AvatarImage
                  v-if="organizationStore.currentOrganization.profilePicture"
                  :src="
                    organizationStore.currentOrganization.profilePicture?.url
                  "
                  :alt="organizationStore.currentOrganization.name"
                />
                <AvatarFallback class="rounded-lg">
                  {{
                    organizationStore.currentOrganization?.name
                      ?.slice(0, 2)
                      .toUpperCase() || ""
                  }}
                </AvatarFallback>
              </template>
              <template v-else>
                <Skeleton class="h-8 w-8 rounded-lg" />
              </template>
            </Avatar>

            <div class="grid flex-1 text-left text-sm leading-tight">
              <span
                class="truncate font-semibold"
                :class="{
                  'text-foreground': organizationStore.currentOrganization,
                  'text-muted-foreground':
                    !organizationStore.currentOrganization,
                }"
              >
                {{
                  organizationStore.currentOrganization?.name ||
                  "Select an Organization"
                }}
              </span>
              <span
                class="truncate text-xs"
                :class="{
                  'text-muted-foreground':
                    !organizationStore.currentOrganization,
                }"
              >
                {{ organizationStore.currentOrganization?.plan || "" }}
              </span>
            </div>
            <ChevronsUpDown class="ml-auto" />
          </SidebarMenuButton>
        </DropdownMenuTrigger>

        <DropdownMenuContent
          class="w-[--reka-dropdown-menu-trigger-width] min-w-56 rounded-lg"
          align="start"
          :side="isMobile ? 'bottom' : 'right'"
          :side-offset="17"
        >
          <DropdownMenuLabel class="text-xs text-muted-foreground">
            Organizations
          </DropdownMenuLabel>

          <DropdownMenuItem
            v-for="organization in organizationStore.organizations"
            :key="organization.id"
            class="gap-2 p-2 cursor-pointer"
            @click="organizationStore.switchOrganization(organization.id)"
          >
            <Avatar class="h-8 w-8 rounded-lg">
              <AvatarImage
                v-if="organization.profilePicture"
                :src="organization.profilePicture?.url"
                :alt="organization.name"
              />
              <AvatarFallback class="border-1 border-gray-200 rounded-lg">
                {{
                  organization.name.charAt(0).toUpperCase() +
                    organization.name.charAt(1)?.toUpperCase() || ""
                }}
              </AvatarFallback>
            </Avatar>
            {{ organization.name }}
          </DropdownMenuItem>

          <DropdownMenuSeparator />

          <DropdownMenuItem
            class="gap-2 p-2 cursor-pointer"
            @click="openDialog"
          >
            <div
              class="flex size-6 items-center justify-center rounded-md border bg-background"
            >
              <Plus class="size-4" />
            </div>
            <div class="font-medium text-muted-foreground">
              Add Organization
            </div>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </SidebarMenuItem>
  </SidebarMenu>

  <CreateOrganizationModal
    :open="dialogOpen"
    @update:open="dialogOpen = $event"
    @created="onCreated"
  />
</template>
