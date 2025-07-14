import { defineStore } from "pinia";
import { ref, computed, watch } from "vue";

import { useOrganizationStore } from "./organization.store.ts";

import NotificationService, {
  Notification,
  PaginationOptions,
  PaginatedResponse,
} from "@/services/notification.service.ts";

type PaginationMeta = PaginatedResponse<Notification>["meta"];

function defaultPagination(): PaginationMeta {
  return {
    totalItems: 0,
    itemCount: 0,
    itemsPerPage: 10,
    totalPages: 0,
    currentPage: 1,
  };
}

export const useNotificationStore = defineStore("notifications", () => {
  const organizationStore = useOrganizationStore();
  const userNotifications = ref<Notification[]>([]);
  const membershipNotifications = ref<Notification[]>([]);

  const userPaginationMeta = ref<PaginationMeta>(defaultPagination());
  const membershipPaginationMeta = ref<PaginationMeta>(defaultPagination());

  const loadingUser = ref(true);
  const loadingMembership = ref(true);

  const errorUser = ref<string | null>(null);
  const errorMembership = ref<string | null>(null);
  const userUnreadCount = computed(
    () => userNotifications.value.filter((n) => !n.readAt).length,
  );
  const membershipUnreadCount = computed(
    () => membershipNotifications.value.filter((n) => !n.readAt).length,
  );
  const totalUnreadCount = computed(
    () => userUnreadCount.value + membershipUnreadCount.value,
  );

  async function fetchUserNotifications(options?: Partial<PaginationOptions>) {
    loadingUser.value = true;
    errorUser.value = null;

    try {
      const params: PaginationOptions = {
        page: userPaginationMeta.value.currentPage,
        limit: userPaginationMeta.value.itemsPerPage,
        ...options,
      };
      const res: PaginatedResponse<Notification> =
        await NotificationService.listUserNotifications(params);

      userNotifications.value = res.data;
      userPaginationMeta.value = res.meta;
    } catch (err: any) {
      errorUser.value = err.message || "Failed to load user notifications.";
    } finally {
      loadingUser.value = false;
    }
  }

  async function fetchMembershipNotifications(
    options?: Partial<PaginationOptions>,
  ) {
    const orgId = organizationStore.currentOrgId;
    if (!orgId) {
      membershipNotifications.value = [];
      membershipPaginationMeta.value = defaultPagination();
      return;
    }

    loadingMembership.value = true;
    errorMembership.value = null;

    try {
      const params: PaginationOptions = {
        page: membershipPaginationMeta.value.currentPage,
        limit: membershipPaginationMeta.value.itemsPerPage,
        ...options,
      };
      const res: PaginatedResponse<Notification> =
        await NotificationService.listMembershipNotifications(orgId, params);

      membershipNotifications.value = res.data;
      membershipPaginationMeta.value = res.meta;
    } catch (err: any) {
      errorMembership.value =
        err.message || "Failed to load membership notifications.";
    } finally {
      loadingMembership.value = false;
    }
  }

  async function markUserNotificationRead(id: string) {
    const updated = await NotificationService.markUserNotificationAsRead(id);
    const i = userNotifications.value.findIndex((n) => n.id === id);
    if (i !== -1) userNotifications.value[i] = updated;
  }

  async function markMembershipNotificationRead(id: string) {
    const orgId = organizationStore.currentOrgId;
    if (!orgId) throw new Error("No current organization selected");

    const updated = await NotificationService.markMembershipNotificationAsRead(
      orgId,
      id,
    );
    const i = membershipNotifications.value.findIndex((n) => n.id === id);
    if (i !== -1) membershipNotifications.value[i] = updated;
  }

  async function markAllUserNotificationsRead() {
    await NotificationService.markAllUserNotificationsAsRead();
    const now = new Date().toISOString();
    userNotifications.value = userNotifications.value.map((n) => ({
      ...n,
      readAt: now,
    }));
  }

  async function markAllMembershipNotificationsRead() {
    const orgId = organizationStore.currentOrgId;
    if (!orgId) throw new Error("No current organization selected");

    await NotificationService.markAllMembershipNotificationsAsRead(orgId);
    const now = new Date().toISOString();
    membershipNotifications.value = membershipNotifications.value.map((n) => ({
      ...n,
      readAt: now,
    }));
  }
  async function hydrate() {
    loadingUser.value = true;
    loadingMembership.value = true;
    await organizationStore.loadOrganizations?.();

    try {
      const userRes = await NotificationService.listUserNotifications({
        page: 1,
        limit: 10,
      });
      userNotifications.value = userRes.data;
      userPaginationMeta.value = userRes.meta;
    } catch {
      userNotifications.value = [];
      userPaginationMeta.value = defaultPagination();
    } finally {
      loadingUser.value = false;
    }

    if (organizationStore.currentOrgId) {
      try {
        const membershipRes =
          await NotificationService.listMembershipNotifications(
            organizationStore.currentOrgId,
            { page: 1, limit: 10 },
          );
        membershipNotifications.value = membershipRes.data;
        membershipPaginationMeta.value = membershipRes.meta;
      } catch {
        membershipNotifications.value = [];
        membershipPaginationMeta.value = defaultPagination();
      } finally {
        loadingMembership.value = false;
      }
    } else {
      membershipNotifications.value = [];
      membershipPaginationMeta.value = defaultPagination();
      loadingMembership.value = false;
    }
  }

  function clear() {
    userNotifications.value = [];
    membershipNotifications.value = [];
    errorUser.value = null;
    errorMembership.value = null;
    loadingUser.value = false;
    loadingMembership.value = false;
    userPaginationMeta.value = defaultPagination();
    membershipPaginationMeta.value = defaultPagination();
  }

  watch(
    () => organizationStore.currentOrgId,
    () => {
      membershipNotifications.value = [];
      membershipPaginationMeta.value = defaultPagination();
      if (organizationStore.currentOrgId) fetchMembershipNotifications();
    },
    { immediate: true },
  );

  return {
    userNotifications,
    membershipNotifications,
    userPaginationMeta,
    membershipPaginationMeta,
    loadingUser,
    loadingMembership,
    errorUser,
    errorMembership,
    userUnreadCount,
    membershipUnreadCount,
    totalUnreadCount,
    fetchUserNotifications,
    fetchMembershipNotifications,
    markUserNotificationRead,
    markMembershipNotificationRead,
    markAllUserNotificationsRead,
    markAllMembershipNotificationsRead,
    hydrate,
    clear,
  };
});
