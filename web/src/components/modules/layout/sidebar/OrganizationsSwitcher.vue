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

const { isMobile } = useSidebar();
const route = useRoute();
const router = useRouter();

interface SimpleOrganization {
  id: string;
  name: string;
  plan: string;
}

const organizations = ref<SimpleOrganization[]>([]);
const activeOrganization = ref<SimpleOrganization | null>(null);

onMounted(async () => {
  try {
    const orgs = await OrganizationService.getUserOrganizations();
    organizations.value = orgs.map((org) => ({
      id: org.id,
      name: org.name,
      plan: org.plan,
    }));

    const orgIdFromUrl = route.params.orgId as string | undefined;

    const matchedOrg =
      organizations.value.find((org) => org.id === orgIdFromUrl) ??
      organizations.value[0] ??
      null;

    activeOrganization.value = matchedOrg;

    if (!orgIdFromUrl && matchedOrg) {
      router.replace({
        ...route,
        params: { ...route.params, orgId: matchedOrg.id },
      });
    }
  } catch (error) {
    console.error("Failed to fetch organizations", error);
  }
});

const getInitials = (name: string) => name.slice(0, 2).toUpperCase();

watch(activeOrganization, (org) => {
  if (org && org.id !== route.params.orgId) {
    router.push({ ...route, params: { ...route.params, orgId: org.id } });
  }
});
</script>

<template>
  <SidebarMenu>
    <SidebarMenuItem>
      <DropdownMenu>
        <DropdownMenuTrigger as-child>
          <SidebarMenuButton
            size="lg"
            :disabled="organizations.length === 0"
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
                {{ activeOrganization?.name || "No Organizations" }}
              </span>
              <span class="truncate text-xs">
                {{ activeOrganization?.plan || "" }}
              </span>
            </div>
            <ChevronsUpDown class="ml-auto" />
          </SidebarMenuButton>
        </DropdownMenuTrigger>

        <DropdownMenuContent
          v-if="organizations.length > 0"
          class="w-[--reka-dropdown-menu-trigger-width] min-w-56 rounded-lg"
          align="start"
          :side="isMobile ? 'bottom' : 'right'"
          :side-offset="4"
        >
          <DropdownMenuLabel class="text-xs text-muted-foreground">
            Organizations
          </DropdownMenuLabel>

          <DropdownMenuItem
            v-for="organization in organizations"
            :key="organization.id"
            class="gap-2 p-2"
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

          <DropdownMenuItem class="gap-2 p-2">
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
</template>
