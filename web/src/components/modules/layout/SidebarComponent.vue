<template>
  <Sidebar side="left" variant="sidebar" collapsible="icon">
    <SidebarHeader>
      <OrganizationsSwitcher />
    </SidebarHeader>

    <SidebarContent>
      <SidebarGroup v-for="group in menuGroups" :key="group.label">
        <SidebarGroupLabel>{{ group.label }}</SidebarGroupLabel>
        <SidebarGroupContent>
          <SidebarMenu>
            <template v-for="item in group.items" :key="item.label">
              <Collapsible
                v-if="item.items"
                :default-open="item.defaultOpen || false"
                class="group/collapsible"
              >
                <SidebarMenuItem>
                  <CollapsibleTrigger as-child>
                    <SidebarMenuButton
                      :class="{
                        'opacity-50 pointer-events-none':
                          isDisabledGroup(group),
                      }"
                    >
                      <div class="relative">
                        <component :is="item.icon" class="h-4 w-4 mr-2" />
                        <div
                          v-if="item.signal || hasSubItemSignal(item)"
                          class="absolute -top-1 -right-0 w-2 h-2 bg-red-500 rounded-full"
                        ></div>
                      </div>
                      <span>{{ item.label }}</span>
                      <ChevronRight
                        class="ml-auto h-4 w-4 transition-transform group-data-[state=open]/collapsible:rotate-90"
                      />
                    </SidebarMenuButton>
                  </CollapsibleTrigger>

                  <CollapsibleContent>
                    <SidebarMenuSub>
                      <SidebarMenuSubItem
                        v-for="subitem in item.items"
                        :key="subitem.label"
                        :class="{
                          'opacity-50 pointer-events-none':
                            isDisabledGroup(group),
                        }"
                      >
                        <SidebarMenuSubButton
                          :is-active="isActiveRoute(subitem.name)"
                          as-child
                        >
                          <template v-if="!isDisabledGroup(group)">
                            <router-link
                              :to="getRoute(group, item, subitem)"
                              class="flex items-center"
                            >
                              <div class="relative">
                                <component
                                  :is="subitem.icon"
                                  class="h-4 w-4 mr-2"
                                />
                                <div
                                  v-if="subitem.signal"
                                  class="absolute -top-1 -right-0 w-2 h-2 bg-red-500 rounded-full"
                                ></div>
                              </div>
                              <span>{{ subitem.label }}</span>
                            </router-link>
                          </template>
                          <template v-else>
                            <span class="flex items-center">
                              <component
                                :is="subitem.icon"
                                class="h-4 w-4 mr-2"
                              />
                              <span
                                v-if="subitem.signal"
                                class="absolute -top-1 -right-0 w-2 h-2 bg-red-500 rounded-full"
                              ></span>
                              <span>{{ subitem.label }}</span>
                            </span>
                          </template>
                        </SidebarMenuSubButton>
                      </SidebarMenuSubItem>
                    </SidebarMenuSub>
                  </CollapsibleContent>
                </SidebarMenuItem>
              </Collapsible>

              <SidebarMenuItem
                v-else
                :class="{
                  'opacity-50 pointer-events-none': isDisabledGroup(group),
                }"
              >
                <SidebarMenuButton
                  :is-active="isActiveRoute(item.name)"
                  as-child
                >
                  <template v-if="!isDisabledGroup(group)">
                    <router-link
                      :to="getRoute(group, item)"
                      class="flex items-center"
                    >
                      <div class="relative">
                        <component :is="item.icon" class="h-4 w-4 mr-2" />
                        <div
                          v-if="item.signal"
                          class="absolute -top-1 -right-0 w-2 h-2 bg-red-500 rounded-full"
                        ></div>
                      </div>
                      <span>{{ item.label }}</span>
                    </router-link>
                  </template>
                  <template v-else>
                    <span class="flex items-center">
                      <span class="relative">
                        <component :is="item.icon" class="h-4 w-4 mr-2" />
                        <span
                          v-if="item.signal"
                          class="absolute -top-1 -right-0 w-2 h-2 bg-red-500 rounded-full"
                        ></span>
                      </span>
                      <span>{{ item.label }}</span>
                    </span>
                  </template>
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
  Users,
  Building,
  ChevronRight,
  Settings,
  User,
  Bell,
  CalendarCog,
  Puzzle,
  Inbox,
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
  SidebarFooter,
  SidebarGroupContent,
  SidebarGroupLabel,
} from "@/components/ui/sidebar";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import OrganizationsSwitcher from "@/components/modules/layout/sidebar/OrganizationsSwitcher.vue";
import UserProfile from "@/components/modules/layout/sidebar/UserProfileDropdown.vue";
import { useOrganizationStore } from "@/stores/organization.store.js";
import { useNotificationStore } from "@/stores/notification.store.ts";

const orgStore = useOrganizationStore();
const route = useRoute();

const notificationStore = useNotificationStore();

const hasOrganization = computed(() => Boolean(orgStore.currentOrgId));

function isDisabledGroup(group) {
  return group?.label === "Organization" && !hasOrganization.value;
}
function isActiveRoute(name) {
  return route.name === name;
}

function getRoute(group, item, subitem = null) {
  const routeName = subitem ? subitem.name : item.name;

  if (group.label === "Organization") {
    return {
      name: routeName,
      params: { orgId: orgStore.currentOrgId },
    };
  }

  return { name: routeName };
}

function hasSubItemSignal(item) {
  return item.items && item.items.some((subitem) => subitem.signal);
}
const menuGroups = computed(() => [
  {
    label: "Organization",
    items: [
      {
        label: "Calendars",
        name: "Calendars",
        icon: CalendarCog,
        signal: false,
      },
      {
        label: "Forms",
        name: "FormsLibrary",
        icon: Inbox,
        signal: false,
      },
      {
        label: "Members",
        name: "Members",
        icon: Users,
        signal: false,
      },
      {
        label: "Plugins",
        name: "Plugins",
        icon: Puzzle,
        signal: false,
      },
      {
        label: "Settings",
        name: "OrganizationSettings",
        icon: Settings,
        signal: false,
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
        signal: false,
      },
      {
        label: "Organizations",
        name: "Organizations",
        icon: Building,
        signal: false,
      },
      {
        label: "Notifications",
        name: "Notifications",
        icon: Bell,
        signal: notificationStore.totalUnreadCount > 0,
      },
    ],
  },
]);
</script>
