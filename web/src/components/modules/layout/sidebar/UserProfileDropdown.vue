<script setup lang="ts">
import {
  BadgeCheck,
  Bell,
  ChevronsUpDown,
  CreditCard,
  LogOut,
  Sparkles,
} from "lucide-vue-next";
import { useRouter } from "vue-router";
import { computed } from "vue";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { SidebarMenuButton } from "@/components/ui/sidebar";
import { useSidebar } from "@/components/ui/sidebar";
import { useAuthStore } from "@/stores/auth.store.ts";
import { Skeleton } from "@/components/ui/skeleton";

const auth = useAuthStore();
const { isMobile } = useSidebar();
const router = useRouter();

const user = computed(() => auth.user);

function handleLogout() {
  router.push("/logout");
}
function handleNotifications() {
  router.push({ name: "Notifications" });
}
</script>

<template>
  <DropdownMenu>
    <DropdownMenuTrigger as-child>
      <SidebarMenuButton
        size="lg"
        class="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
      >
        <Avatar class="h-8 w-8 rounded-lg">
          <template v-if="user">
            <AvatarImage
              v-if="user.profilePicture"
              :src="user.profilePicture?.url"
              :alt="user.firstName"
            />
            <AvatarFallback class="border-1 border-gray-200 rounded-lg">
              {{
                user?.firstName?.charAt(0).toUpperCase() +
                  user?.lastName?.charAt(0).toUpperCase() || ""
              }}
            </AvatarFallback>
          </template>
          <template v-else>
            <Skeleton class="h-8 w-8 rounded-lg" />
          </template>
        </Avatar>
        <div class="grid flex-1 text-left text-sm leading-tight">
          <template v-if="user">
            <span class="truncate font-semibold">
              {{ `${user.firstName} ${user.lastName}` }}
            </span>
            <span class="truncate text-xs">{{ user.email }}</span>
          </template>
          <template v-else>
            <Skeleton class="h-4 w-24 rounded mb-1" />
            <Skeleton class="h-3 w-32 rounded" />
          </template>
        </div>

        <ChevronsUpDown class="ml-auto size-4" />
      </SidebarMenuButton>
    </DropdownMenuTrigger>

    <DropdownMenuContent
      v-if="user"
      class="w-[--reka-dropdown-menu-trigger-width] min-w-56 rounded-lg"
      :side="isMobile ? 'bottom' : 'right'"
      align="end"
      :side-offset="17"
    >
      <DropdownMenuLabel class="p-0 font-normal">
        <div class="flex items-center gap-2 px-1 py-1.5 text-left text-sm">
          <Avatar class="h-8 w-8 rounded-lg">
            <AvatarImage
              v-if="user.profilePicture"
              :src="user.profilePicture?.url"
              :alt="user.firstName"
            />
            <AvatarFallback class="border-1 border-gray-200 rounded-lg">
              {{
                user?.firstName?.charAt(0).toUpperCase() +
                  user?.lastName?.charAt(0).toUpperCase() || ""
              }}
            </AvatarFallback>
          </Avatar>
          <div class="grid flex-1 text-left text-sm leading-tight">
            <span class="truncate font-semibold">
              {{ `${user.firstName} ${user.lastName}` }}
            </span>

            <span class="truncate text-xs">{{ user.email }}</span>
          </div>
        </div>
      </DropdownMenuLabel>

      <DropdownMenuSeparator />

      <DropdownMenuGroup>
        <!-- todo implement billing overview
        <DropdownMenuItem>
          <Sparkles class="mr-2 h-4 w-4" />
          Upgrade to Pro
        </DropdownMenuItem>-->
      </DropdownMenuGroup>

      <!--<DropdownMenuSeparator />-->

      <DropdownMenuGroup>
        <DropdownMenuItem>
          <BadgeCheck class="mr-2 h-4 w-4" />
          Account
        </DropdownMenuItem>
        <!-- todo implement billing overview
         <DropdownMenuItem>
          <CreditCard class="mr-2 h-4 w-4"/>
          Billing
        </DropdownMenuItem>-->
        <DropdownMenuItem @click="handleNotifications">
          <Bell class="mr-2 h-4 w-4" />
          Notifications
        </DropdownMenuItem>
      </DropdownMenuGroup>

      <DropdownMenuSeparator />

      <DropdownMenuItem class="text-red-600" @click="handleLogout">
        <LogOut class="mr-2 h-4 w-4" />
        Log out
      </DropdownMenuItem>
    </DropdownMenuContent>
  </DropdownMenu>
</template>
