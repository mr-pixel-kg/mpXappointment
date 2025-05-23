<template>
  <Sidebar side="left" variant="sidebar" collapsible="icon">
    <SidebarHeader>
      <div>
        <OrganizationsSwitcher />
      </div>
    </SidebarHeader>

    <SidebarContent>
      <SidebarGroup v-for="(group, index) in allMenuGroups" :key="index">
        <SidebarGroupLabel>{{ group.label }}</SidebarGroupLabel>
        <SidebarGroupContent>
          <SidebarMenu>
            <SidebarMenuItem
              v-for="item in group.items"
              :key="item.label"
              :class="{
                'opacity-50 pointer-events-none':
                  group.label === 'Organization' && !hasOrg,
              }"
            >
              <SidebarMenuButton :is-active="route.name === item.name" as-child>
                <router-link
                  v-if="!(group.label === 'Organization' && !hasOrg)"
                  :to="{ name: item.name }"
                >
                  <component :is="item.icon" class="h-4 w-4 mr-2" />
                  <span>{{ item.label }}</span>
                </router-link>

                <span v-else class="flex items-center">
                  <component :is="item.icon" class="h-4 w-4 mr-2" />
                  <span>{{ item.label }}</span>
                </span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarGroupContent>
      </SidebarGroup>
    </SidebarContent>

    <SidebarFooter>
      <UserProfile />
    </SidebarFooter>
  </Sidebar>
</template>

<script setup>
import { computed } from "vue";
import { useRoute } from "vue-router";
import { Home, Users, User, Building } from "lucide-vue-next";

import {
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarGroup,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
} from "@/components/ui/sidebar";
import OrganizationsSwitcher from "@/components/modules/layout/sidebar/OrganizationsSwitcher.vue";
import {
  SidebarFooter,
  SidebarGroupContent,
  SidebarGroupLabel,
} from "@/components/ui/sidebar/index.js";
import UserProfile from "@/components/modules/layout/sidebar/UserProfile.vue";

const route = useRoute();
const hasOrg = computed(() => !!route.params.orgId);

const allMenuGroups = [
  {
    label: "Organization",
    items: [
      { label: "Home", name: "Home", icon: Home },
      { label: "Members", name: "Members", icon: Users },
    ],
  },
  {
    label: "Account",
    items: [
      { label: "Profile", name: "Profile", icon: User },
      { label: "Organizations", name: "Organizations", icon: Building },
    ],
  },
];
</script>
