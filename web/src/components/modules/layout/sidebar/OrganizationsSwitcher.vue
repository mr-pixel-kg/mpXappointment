<script setup lang="ts">
import { onMounted, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { ChevronsUpDown, Plus } from "lucide-vue-next";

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
import { OrganizationService } from "@/services";
import CreateOrganizationModal from "@/components/modules/organization/CreateOrganizationModal.vue";

const { isMobile } = useSidebar();

interface SimpleOrganization {
  id: string;
  name: string;
  plan: string;
}

const dialogOpen = ref(false);
function openDialog() {
  dialogOpen.value = true;
}

const organizations = ref<SimpleOrganization[]>([]);
const activeOrganization = ref<SimpleOrganization | null>(null);
const route = useRoute();
const router = useRouter();

async function fetchOrganizations() {
  try {
    const orgs = await OrganizationService.getUserOrganizations();
    organizations.value = orgs.map((org) => ({
      id: org.id,
      name: org.name,
      plan: org.plan,
    }));

    if (route.params.orgId) {
      const orgIdFromUrl = route.params.orgId as string | undefined;

      const matchedOrg =
        organizations.value.find((org) => org.id === orgIdFromUrl) ??
        organizations.value[0] ??
        null;

      activeOrganization.value = matchedOrg;

      if (!orgIdFromUrl && matchedOrg && route.name) {
        await router.replace({
          name: route.name,
          params: { ...(route.params || {}), orgId: matchedOrg.id },
          query: route.query,
        });
      }
    } else {
      activeOrganization.value = null;
    }
  } catch (error) {
    console.error("Failed to fetch organizations", error);
  }
}

onMounted(fetchOrganizations);

const getInitials = (name: string) => name.slice(0, 2).toUpperCase();

watch(activeOrganization, (org) => {
  if (!route.params.orgId) {
    if (org && org.id !== route.params.orgId) {
      router.push({
        name: "Organization",
        params: {
          ...(route.params || {}),
          orgId: org.id,
        },
      });
    }
  } else {
    if (org && org.id !== route.params.orgId) {
      router.push({
        name: route.name as string,
        params: {
          ...(route.params || {}),
          orgId: org.id,
        },
      });
    }
  }
});
watch(
  () => route.params.orgId,
  (newOrgId) => {
    if (!newOrgId) {
      activeOrganization.value = null;
      return;
    }

    const matchedOrg = organizations.value.find((org) => org.id === newOrgId);
    if (matchedOrg) {
      activeOrganization.value = matchedOrg;
    } else {
      activeOrganization.value = null;
    }
  },
);

async function onCreated() {
  await fetchOrganizations();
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
            <div
              class="flex aspect-square size-8 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground text-xs font-bold"
            >
              {{
                activeOrganization ? getInitials(activeOrganization.name) : "NA"
              }}
            </div>
            <div class="grid flex-1 text-left text-sm leading-tight">
              <span class="truncate font-semibold">
                {{ activeOrganization?.name || "Select a Organization" }}
              </span>
              <span class="truncate text-xs">
                {{ activeOrganization?.plan || "" }}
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
            v-for="organization in organizations"
            :key="organization.id"
            class="gap-2 p-2 cursor-pointer"
            @click="activeOrganization = organization"
          >
            <div
              class="flex size-6 items-center justify-center rounded-sm border text-xs font-bold"
            >
              {{ getInitials(organization.name) }}
            </div>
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
