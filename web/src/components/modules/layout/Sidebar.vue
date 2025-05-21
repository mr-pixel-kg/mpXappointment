<template>
  <Sidebar side="left" variant="sidebar" collapsible="icon">
    <SidebarHeader>
      <OrganizationsSwitcher />
    </SidebarHeader>

    <SidebarContent>
      <SidebarGroup>
        <SidebarMenu>
          <SidebarMenuItem v-for="item in menuItems" :key="item.label">
            <SidebarMenuButton as-child>
              <router-link :to="{ name: item.name }">
                <component :is="item.icon" class="h-4 w-4 mr-2" />
                <span>{{ item.label }}</span>
              </router-link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarGroup>
    </SidebarContent>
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

const menuItems = [
  { label: "Home", name: "Home", icon: Home },
  { label: "Members", name: "Members", icon: Users },
];
</script>
