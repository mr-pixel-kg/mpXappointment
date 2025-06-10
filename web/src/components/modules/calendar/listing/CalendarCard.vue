<script setup lang="ts">
import { RouterLink } from "vue-router";
import { Globe, Lock } from "lucide-vue-next";

import { CalendarService } from "@/services";
import {
  Card,
  CardTitle,
  CardDescription,
  CardFooter,
} from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";

interface Props {
  calendar: CalendarService.Calendar;
  authStore: any;
}

const props = defineProps<Props>();

function getInitials(name: string) {
  if (!name) return "";
  return name.charAt(0).toUpperCase() + (name.charAt(1)?.toUpperCase() || "");
}

function getFullName(user?: { firstName: string; lastName: string }) {
  if (!user) return "";
  return `${user.firstName} ${user.lastName}`.trim();
}

function isOwner(calendar: CalendarService.Calendar) {
  return calendar.createdBy?.user?.id === props.authStore.user?.id;
}

function formatDate(dateString: string) {
  return new Date(dateString).toLocaleDateString();
}
</script>

<template>
  <RouterLink
    :to="{ name: 'Details', params: { calendarId: calendar.id } }"
    class="focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 rounded-lg"
  >
    <Card
      class="relative gap-0 h-48 p-4 flex flex-col transition-all duration-200 cursor-pointer group"
    >
      <div class="absolute top-4 right-4 flex items-center gap-3">
        <span class="relative flex h-3 w-3">
          <span
            class="absolute inline-flex h-full w-full rounded-full"
            :class="
              calendar.isActive ? 'bg-green-400 animate-ping' : 'bg-gray-400'
            "
            aria-hidden="true"
          />
          <span
            class="relative inline-flex rounded-full h-3 w-3"
            :class="calendar.isActive ? 'bg-green-500' : 'bg-gray-500'"
            :title="calendar.isActive ? 'Active' : 'Inactive'"
          />
        </span>
      </div>

      <div class="flex items-start gap-3 mb-3">
        <Avatar class="w-10 rounded-md h-10">
          <AvatarImage class="rounded-none" :src="calendar.pfp?.url || ''" />
          <AvatarFallback class="text-xs rounded-none">
            {{ getInitials(calendar.name) }}
          </AvatarFallback>
        </Avatar>

        <div class="flex-1 min-w-0">
          <CardTitle class="text-base leading-tight truncate transition-colors">
            {{ calendar.name }}
          </CardTitle>
          <div class="relative">
            <div class="overflow-x-auto scrollbar-none whitespace-nowrap pr-8">
              <div class="inline-flex">
                <Badge
                  v-for="(tag, index) in calendar.tags"
                  :key="index"
                  variant="secondary"
                  class="text-xs mr-1"
                >
                  {{ tag }}
                </Badge>
              </div>
            </div>
            <div
              class="pointer-events-none absolute top-0 right-0 h-full w-8"
              style="
                background: linear-gradient(
                  to right,
                  rgba(255, 255, 255, 0),
                  white 90%
                );
              "
            />
          </div>
        </div>
      </div>

      <CardDescription
        class="text-xs overflow-hidden text-ellipsis"
        style="hyphens: auto; word-break: break-word"
      >
        {{ calendar?.description || "No description available" }}
      </CardDescription>

      <CardFooter class="w-full mt-auto p-0">
        <div class="w-full">
          <div class="flex items-center gap-2">
            <Avatar class="h-6 rounded-md w-6">
              <AvatarImage
                class="rounded-none"
                :src="calendar.createdBy?.user.pfp?.url || ''"
              />
              <AvatarFallback class="text-xs rounded-none">
                {{ getInitials(getFullName(calendar.createdBy?.user)) }}
              </AvatarFallback>
            </Avatar>
            <span class="text-xs text-muted-foreground truncate flex-1">
              {{
                isOwner(calendar)
                  ? "You"
                  : getFullName(calendar.createdBy?.user)
              }}
            </span>
          </div>
          <div class="flex justify-between">
            <div class="text-xs mt-1 text-muted-foreground">
              Created {{ formatDate(calendar.createdAt) }}
            </div>
            <Badge
              :variant="calendar.isPublic ? 'default' : 'secondary'"
              class="text-xs"
            >
              <Globe v-if="calendar.isPublic" class="h-3 w-3 mr-1" />
              <Lock v-else class="h-3 w-3 mr-1" />
              {{ calendar.isPublic ? "Public" : "Private" }}
            </Badge>
          </div>
        </div>
      </CardFooter>
    </Card>
  </RouterLink>
</template>
