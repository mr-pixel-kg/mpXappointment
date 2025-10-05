<template>
  <div
    class="flex items-start space-x-3 border-l-4 px-4 py-3"
    :class="notification.readAt ? 'border-transparent' : 'border-primary'"
  >
    <div class="flex-shrink-0 mt-1">
      <div
        class="w-8 h-8 rounded-full flex items-center justify-center"
        :class="getTypeColor(notification.type)"
      >
        <component :is="getTypeIcon(notification.type)" class="h-4 w-4" />
      </div>
    </div>

    <div class="flex-1 min-w-0">
      <div class="flex items-start justify-between">
        <div class="flex-1">
          <div class="flex items-center space-x-2">
            <h4 class="text-sm font-medium">
              {{ notification.title }}
            </h4>
            <Badge
              :variant="getPriorityVariant(notification.priority)"
              class="text-xs"
            >
              {{ notification.priority }}
            </Badge>
          </div>
          <p class="text-sm text-muted-foreground mt-1">
            {{ notification.message }}
          </p>
          <div class="flex items-center space-x-4 mt-2">
            <time class="text-xs text-muted-foreground">
              {{ formatDate(notification.createdAt) }}
            </time>
            <Badge variant="outline" class="text-xs">
              {{ notification.type }}
            </Badge>
          </div>
        </div>

        <div class="flex items-center space-x-2 ml-4 min-w-[100px] justify-end">
          <template v-if="notification.type === 'invite'">
            <Button
              :disabled="notification.readAt"
              variant="default"
              size="sm"
              aria-label="Accept invitation"
              @click="handleInvitationAction('accept')"
            >
              Accept
            </Button>
            <Button
              :disabled="notification.readAt"
              variant="outline"
              size="sm"
              aria-label="Reject invitation"
              @click="handleInvitationAction('reject')"
            >
              Reject
            </Button>
          </template>

          <template v-else-if="notification.actionUrl">
            <Button
              variant="outline"
              size="sm"
              aria-label="Open action link"
              @click="handleAction"
            >
              <ExternalLink class="h-3 w-3 mr-1" />
              Open
            </Button>
          </template>

          <template v-else-if="notification.type === 'organization'">
            <div v-if="notification?.payload?.calendarId">
              <router-link
                :to="{
                  name: 'CalendarDetails',
                  params: {
                    calendarId: notification?.payload?.calendarId,
                    orgId: organizationStore.currentOrgId,
                  },
                }"
              >
                <Button
                  variant="outline"
                  size="sm"
                  aria-label="Open action link"
                  @click="handleAction"
                >
                  <Calendar class="h-3 w-3 mr-1" />
                  Open
                </Button>
              </router-link>
            </div>
          </template>

          <DropdownMenu>
            <DropdownMenuTrigger as-child>
              <Button variant="ghost" size="sm">
                <MoreHorizontal class="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem
                v-if="!notification.readAt && notification.type !== 'invite'"
                @click="$emit('mark-read')"
              >
                <Check class="h-4 w-4 mr-2" />
                Mark as read
              </DropdownMenuItem>
              <DropdownMenuItem @click="showDetails = true">
                <Eye class="h-4 w-4 mr-2" />
                View details
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                class="text-destructive"
                @click="$emit('delete')"
              >
                <Trash2 class="h-4 w-4 mr-2" />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </div>
  </div>
  <NotificationDetailsDialog
    v-model="showDetails"
    :notification="notification"
  />
</template>
<script setup lang="ts">
import { ref } from "vue";
import {
  Bell,
  Users,
  AlertTriangle,
  Settings,
  Building,
  User,
  Check,
  Eye,
  Trash2,
  MoreHorizontal,
  ExternalLink,
  Calendar,
} from "lucide-vue-next";
import { toast } from "vue-sonner";

import NotificationDetailsDialog from "./NotificationDetailsDialog.vue";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type {
  Notification,
  NotificationType,
  NotificationPriority,
} from "@/services/notification.service";
import membershipService from "@/services/membership.service.ts";
import { useOrganizationStore } from "@/stores/organization.store.ts";
const organizationStore = useOrganizationStore();
const props = defineProps<{
  notification: Notification;
}>();

const emit = defineEmits<{
  "mark-read": [];
  delete: [];
}>();

const showDetails = ref(false);

const getTypeIcon = (type: NotificationType) => {
  const icons = {
    general: Bell,
    invite: Users,
    alert: AlertTriangle,
    system: Settings,
    organization: Building,
    user: User,
  };
  return icons[type] || Bell;
};

const getTypeColor = (type: NotificationType) => {
  const colors = {
    general: "bg-blue-100 text-blue-600",
    invite: "bg-green-100 text-green-600",
    alert: "bg-red-100 text-red-600",
    system: "bg-gray-100 text-gray-600",
    organization: "bg-purple-100 text-purple-600",
    user: "bg-orange-100 text-orange-600",
  };
  return colors[type] || "bg-gray-100 text-gray-600";
};

const getPriorityVariant = (
  priority: NotificationPriority,
): "default" | "destructive" | "outline" | "secondary" | null | undefined => {
  const variants: Record<
    NotificationPriority,
    "default" | "destructive" | "outline" | "secondary"
  > = {
    low: "secondary",
    normal: "outline",
    high: "default",
    urgent: "destructive",
  };
  return variants[priority];
};

const formatDate = (dateString: string) => {
  return new Date(dateString).toLocaleString();
};

const handleInvitationAction = async (state: "accept" | "reject") => {
  emit("mark-read");

  if (!props.notification.payload?.organizationId) {
    throw new Error("Missing organizationId in notification");
  }

  if (state === "accept") {
    await membershipService.accept(
      props.notification.payload.organizationId,
      props.notification.payload.identifier || "",
    );
    await organizationStore.loadOrganizations();
    toast.success("Successfully accepted invitation");
  } else {
    await membershipService.reject(props.notification.payload.organizationId);
    toast.success("Successfully rejected invitation");
  }
};

const handleAction = () => {
  if (props.notification.actionUrl) {
    window.open(props.notification.actionUrl, "_blank");
  }
  emit("mark-read");
};
</script>
