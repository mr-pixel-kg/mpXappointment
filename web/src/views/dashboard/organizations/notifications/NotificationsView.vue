<script setup lang="ts">
import { onMounted, ref, computed, nextTick } from "vue";
import { CheckCheck, User, Users, AlertCircle } from "lucide-vue-next";
import { toast } from "vue-sonner";

import NotificationList from "./NotificationList.vue";
import NotificationFilters from "./NotificationFilters.vue";

import { useNotificationStore } from "@/stores/notification.store";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import notificationService from "@/services/notification.service.ts";
import { useMembershipStore } from "@/stores/membership.store.ts";

const notificationStore = useNotificationStore();
const activeTab = ref<"user" | "membership">("user");
const isInitialized = ref(false);
const error = ref<string | null>(null);

const defaultUserFilters = {
  page: 1,
  limit: undefined,
  unreadOnly: false,
  type: undefined,
  priority: undefined,
  search: undefined,
};

const defaultMembershipFilters = {
  page: 1,
  limit: undefined,
  unreadOnly: false,
  type: undefined,
  priority: undefined,
  search: undefined,
};
const userFilters = ref({ ...defaultUserFilters });
const membershipFilters = ref({ ...defaultMembershipFilters });

const unreadCount = computed(() => notificationStore.totalUnreadCount);
const isLoading = computed(() => {
  return notificationStore.loadingUser || notificationStore.loadingMembership;
});

const handleError = (message: string, err?: any) => {
  error.value = message;
  console.error(message, err);
  toast.error(message);
};

const clearError = () => {
  error.value = null;
};

const markAllAsRead = async () => {
  try {
    clearError();
    if (activeTab.value === "user") {
      await notificationStore.markAllUserNotificationsRead();
      toast.success("All personal notifications marked as read");
    } else {
      await notificationStore.markAllMembershipNotificationsRead();
      toast.success("All organization notifications marked as read");
    }
  } catch (err) {
    handleError("Failed to mark all notifications as read", err);
  }
};

const markNotificationRead = async (id: string) => {
  try {
    clearError();
    if (activeTab.value === "user") {
      await notificationStore.markUserNotificationRead(id);
    } else {
      await notificationStore.markMembershipNotificationRead(id);
    }
  } catch (err) {
    handleError("Failed to mark notification as read", err);
  }
};

const handlePageChange = async (page: number) => {
  try {
    clearError();
    if (activeTab.value === "user") {
      userFilters.value.page = page;
      await notificationStore.fetchUserNotifications(userFilters.value);
    } else {
      membershipFilters.value.page = page;
      await notificationStore.fetchMembershipNotifications(
        membershipFilters.value,
      );
    }
  } catch (err) {
    handleError("Failed to load notifications", err);
  }
};

const fetchNotifications = async (
  filters: any,
  type: "user" | "membership",
) => {
  try {
    clearError();
    if (type === "user") {
      await notificationStore.fetchUserNotifications(filters);
    } else {
      await notificationStore.fetchMembershipNotifications(filters);
    }
  } catch (err) {
    handleError(`Failed to load ${type} notifications`, err);
  }
};

const handleDelete = async (id: string) => {
  try {
    await notificationService.deleteNotification(id);
    await fetchNotifications(userFilters.value, "user");
    await fetchNotifications(membershipFilters.value, "membership");

    toast.success("Deleting notification");
  } catch (err) {
    handleError("Failed to delete notification", err);
  }
};

const handleTabChange = async (value: "user" | "membership") => {
  activeTab.value = value;

  await nextTick();
  if (value === "user" && !notificationStore.userNotifications.length) {
    await fetchNotifications(userFilters.value, "user");
  } else if (
    value === "membership" &&
    !notificationStore.membershipNotifications.length
  ) {
    await fetchNotifications(membershipFilters.value, "membership");
  }
};

onMounted(async () => {
  try {
    await notificationStore.hydrate();
    isInitialized.value = true;
  } catch (err) {
    handleError("Failed to initialize notifications", err);
  }
});
</script>

<template>
  <div class="space-y-4">
    <div class="flex items-center justify-between">
      <div>
        <h2 class="text-2xl font-semibold tracking-tight">Notifications</h2>
        <p class="text-sm text-muted-foreground">
          Manage your notifications and alerts
        </p>
      </div>
      <div class="flex items-center space-x-2">
        <Badge v-if="unreadCount > 0" variant="destructive">
          {{ unreadCount }} unread
        </Badge>
        <Button
          :disabled="!unreadCount || isLoading"
          variant="outline"
          size="sm"
          @click="markAllAsRead"
        >
          <CheckCheck class="h-4 w-4 mr-2" />
          Mark all read
        </Button>
      </div>
    </div>

    <Alert v-if="error" variant="destructive" class="mb-4">
      <AlertCircle class="h-4 w-4" />
      <AlertDescription>
        {{ error }}
        <Button variant="ghost" size="sm" class="ml-2" @click="clearError">
          Dismiss
        </Button>
      </AlertDescription>
    </Alert>

    <Tabs
      :model-value="activeTab"
      class="w-full"
      @update:model-value="handleTabChange as 'user' | 'membership' | unknown"
    >
      <TabsList class="grid w-full grid-cols-2">
        <TabsTrigger value="user">
          <User class="h-4 w-4 mr-2" />
          Personal
          <Badge
            v-if="notificationStore.userUnreadCount > 0"
            variant="secondary"
            class="ml-2 text-xs"
          >
            {{ notificationStore.userUnreadCount }}
          </Badge>
        </TabsTrigger>
        <TabsTrigger value="membership">
          <Users class="h-4 w-4 mr-2" />
          Organization
          <Badge
            v-if="notificationStore.membershipUnreadCount > 0"
            variant="secondary"
            class="ml-2 text-xs"
          >
            {{ notificationStore.membershipUnreadCount }}
          </Badge>
        </TabsTrigger>
      </TabsList>

      <TabsContent value="user" class="space-y-4">
        <NotificationFilters
          v-model="userFilters"
          :loading="notificationStore.loadingUser"
          @filter-change="() => fetchNotifications(userFilters, 'user')"
        />
        <NotificationList
          :notifications="notificationStore.userNotifications"
          :loading="notificationStore.loadingUser"
          :pagination="notificationStore.userPaginationMeta"
          @mark-read="markNotificationRead"
          @page-change="handlePageChange"
          @delete="handleDelete"
        />
      </TabsContent>

      <TabsContent value="membership" class="space-y-4">
        <NotificationFilters
          v-model="membershipFilters"
          :loading="notificationStore.loadingMembership"
          @filter-change="
            () => fetchNotifications(membershipFilters, 'membership')
          "
        />
        <NotificationList
          :notifications="notificationStore.membershipNotifications"
          :loading="notificationStore.loadingMembership"
          :pagination="notificationStore.membershipPaginationMeta"
          @mark-read="markNotificationRead"
          @page-change="handlePageChange"
          @delete="handleDelete"
        />
      </TabsContent>
    </Tabs>
  </div>
</template>
