<template>
  <Sidebar side="left" variant="sidebar" collapsible="icon">
    <SidebarHeader>
      <OrganizationsSwitcher />
    </SidebarHeader>

    <SidebarContent>
      <SidebarGroup v-for="(group, index) in menuGroups" :key="index">
        <SidebarGroupLabel>{{ group.label }}</SidebarGroupLabel>
        <SidebarGroupContent>
          <SidebarMenu>
            <SidebarMenuItem v-for="item in group.items" :key="item.label">
              <SidebarMenuButton as-child>
                <router-link :to="{ name: item.name }">
                  <component :is="item.icon" class="h-4 w-4 mr-2" />
                  <span>{{ item.label }}</span>
                </router-link>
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
import { Home, Users } from "lucide-vue-next";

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
import UserProfile from "@/components/modules/layout/navbar/UserProfile.vue";

const menuGroups = [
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
      { label: "Profile", name: "Profile", icon: Home },
    ],
  },
];
</script>
