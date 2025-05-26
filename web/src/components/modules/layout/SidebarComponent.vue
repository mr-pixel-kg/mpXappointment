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
            <template v-for="item in group.items" :key="item.label">
              <Collapsible
                v-if="item.subitems"
                :default-open="item.defaultOpen || false"
                class="group/collapsible"
              >
                <SidebarMenuItem>
                  <CollapsibleTrigger as-child>
                    <SidebarMenuButton
                      :class="{
                        'opacity-50 pointer-events-none':
                          group.label === 'Organization' && !hasOrg,
                      }"
                    >
                      <component :is="item.icon" class="h-4 w-4 mr-2" />
                      <span>{{ item.label }}</span>
                      <ChevronRight
                        class="ml-auto h-4 w-4 transition-transform group-data-[state=open]/collapsible:rotate-90"
                      />
                    </SidebarMenuButton>
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    <SidebarMenuSub>
                      <SidebarMenuSubItem
                        v-for="subitem in item.subitems"
                        :key="subitem.label"
                        :class="{
                          'opacity-50 pointer-events-none':
                            group.label === 'Organization' && !hasOrg,
                        }"
                      >
                        <SidebarMenuSubButton
                          :is-active="route.name === subitem.name"
                          as-child
                        >
                          <router-link
                            v-if="!(group.label === 'Organization' && !hasOrg)"
                            :to="{ name: subitem.name }"
                          >
                            <component
                              :is="subitem.icon"
                              class="h-4 w-4 mr-2"
                            />
                            <span>{{ subitem.label }}</span>
                          </router-link>

                          <span v-else class="flex items-center">
                            <component
                              :is="subitem.icon"
                              class="h-4 w-4 mr-2"
                            />
                            <span>{{ subitem.label }}</span>
                          </span>
                        </SidebarMenuSubButton>
                      </SidebarMenuSubItem>
                    </SidebarMenuSub>
                  </CollapsibleContent>
                </SidebarMenuItem>
              </Collapsible>

              <SidebarMenuItem
                v-else
                :class="{
                  'opacity-50 pointer-events-none':
                    group.label === 'Organization' && !hasOrg,
                }"
              >
                <SidebarMenuButton
                  :is-active="route.name === item.name"
                  as-child
                >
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
            </template>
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
import {
  Home,
  Users,
  User,
  Building,
  ChevronRight,
  Settings,
  CreditCard,
  Shield,
  CalendarCog,
} from "lucide-vue-next";

import {
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarGroup,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarMenuSub,
  SidebarMenuSubItem,
  SidebarMenuSubButton,
} from "@/components/ui/sidebar";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import OrganizationsSwitcher from "@/components/modules/layout/sidebar/OrganizationsSwitcher.vue";
import {
  SidebarFooter,
  SidebarGroupContent,
  SidebarGroupLabel,
} from "@/components/ui/sidebar/index.js";
import UserProfile from "@/components/modules/layout/sidebar/UserProfileDropdown.vue";

const route = useRoute();
const hasOrg = computed(() => !!route.params.orgId);

const allMenuGroups = [
  {
    label: "Organization",
    items: [
      {
        label: "Home",
        name: "Home",
        icon: Home,
      },
      {
        label: "Calendars",
        name: "Calendars",
        icon: CalendarCog,
      },
      {
        label: "Members",
        name: "Members",
        icon: Users,
      },
      {
        label: "Settings",
        name: "Settings",
        icon: Settings,
        defaultOpen: false,
        subitems: [
          { label: "General", name: "General", icon: Settings },
          { label: "Billing", name: "Billing", icon: CreditCard },
          { label: "Security", name: "Security", icon: Shield },
        ],
      },
    ],
  },
  {
    label: "Account",
    items: [
      {
        label: "Profile",
        name: "Profile",
        icon: User,
      },
      { label: "2FA", name: "2FA", icon: Shield },
      {
        label: "Organizations",
        name: "Organizations",
        icon: Building,
      },
    ],
  },
];
</script>
