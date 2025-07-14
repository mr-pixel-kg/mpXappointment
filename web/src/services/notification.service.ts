import apiClient from "./client.ts";

export enum NotificationType {
  GENERAL = "general",
  INVITE = "invite",
  ALERT = "alert",
  SYSTEM = "system",
  ORGANIZATION = "organization",
  USER = "user",
}

export enum NotificationPriority {
  LOW = "low",
  NORMAL = "normal",
  HIGH = "high",
  URGENT = "urgent",
}

export interface Notification {
  id: string;
  title: string;
  message: string;
  type: NotificationType;
  priority: NotificationPriority;
  payload?: Record<string, any>;
  actionUrl?: string;
  readAt?: string | null;
  createdAt: string;
}

export interface CreateNotificationDto {
  title: string;
  message: string;
  type?: NotificationType;
  priority?: NotificationPriority;
  payload?: Record<string, any>;
  actionUrl?: string;
}

export interface PaginationOptions {
  page?: number;
  search?: string;
  limit?: number;
  unreadOnly?: boolean;
  type?: NotificationType;
  priority?: NotificationPriority;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: {
    totalItems: number;
    itemCount: number;
    itemsPerPage: number;
    totalPages: number;
    currentPage: number;
  };
}

const NotificationService = {
  async listMembershipNotifications(
    organizationId: string,
    options?: PaginationOptions,
  ): Promise<PaginatedResponse<Notification>> {
    try {
      const params: Record<string, any> = {
        page: options?.page ?? 1,
        limit: options?.limit ?? 10,
        search: options?.search ?? null,
      };
      if (options?.unreadOnly !== undefined)
        params.unreadOnly = options.unreadOnly;
      if (options?.type) params.type = options.type;
      if (options?.priority) params.priority = options.priority;

      const response = await apiClient.get<PaginatedResponse<Notification>>(
        `/notifications/organizations/${organizationId}`,
        { params },
      );
      return response.data;
    } catch (error: any) {
      throw formatApiError(error);
    }
  },

  async markMembershipNotificationAsRead(
    organizationId: string,
    notificationId: string,
  ): Promise<Notification> {
    try {
      const response = await apiClient.patch<Notification>(
        `/notifications/organizations/${organizationId}/${notificationId}/read`,
      );
      return response.data;
    } catch (error: any) {
      throw formatApiError(error);
    }
  },

  async markAllMembershipNotificationsAsRead(
    organizationId: string,
  ): Promise<{ affected: number }> {
    try {
      const response = await apiClient.patch<{ affected: number }>(
        `/notifications/organizations/${organizationId}/read-all`,
      );
      return response.data;
    } catch (error: any) {
      throw formatApiError(error);
    }
  },

  async createMembershipNotification(
    membershipId: string,
    dto: CreateNotificationDto,
  ): Promise<Notification> {
    try {
      const response = await apiClient.post<Notification>(
        `/notifications/memberships/${membershipId}`,
        dto,
      );
      return response.data;
    } catch (error: any) {
      throw formatApiError(error);
    }
  },

  // User Notifications

  async listUserNotifications(
    options?: PaginationOptions,
  ): Promise<PaginatedResponse<Notification>> {
    try {
      const params: Record<string, any> = {
        page: options?.page ?? 1,
        limit: options?.limit ?? 10,
        search: options?.search ?? null,
      };
      if (options?.unreadOnly !== undefined)
        params.unreadOnly = options.unreadOnly;
      if (options?.type) params.type = options.type;
      if (options?.priority) params.priority = options.priority;

      const response = await apiClient.get<PaginatedResponse<Notification>>(
        `/notifications/user`,
        { params },
      );
      return response.data;
    } catch (error: any) {
      throw formatApiError(error);
    }
  },

  async markUserNotificationAsRead(
    notificationId: string,
  ): Promise<Notification> {
    try {
      const response = await apiClient.patch<Notification>(
        `/notifications/user/${notificationId}/read`,
      );
      return response.data;
    } catch (error: any) {
      throw formatApiError(error);
    }
  },

  async markAllUserNotificationsAsRead(): Promise<{ affected: number }> {
    try {
      const response = await apiClient.patch<{ affected: number }>(
        `/notifications/user/read-all`,
      );
      return response.data;
    } catch (error: any) {
      throw formatApiError(error);
    }
  },

  async createUserNotification(
    userId: string,
    dto: CreateNotificationDto,
  ): Promise<Notification> {
    try {
      const response = await apiClient.post<Notification>(
        `/notifications/user/${userId}`,
        dto,
      );
      return response.data;
    } catch (error: any) {
      throw formatApiError(error);
    }
  },

  async deleteNotification(notificationId: string): Promise<void> {
    try {
      await apiClient.delete(`/notifications/${notificationId}`);
    } catch (error: any) {
      throw formatApiError(error);
    }
  },
};

function formatApiError(error: any): Error {
  const message =
    error?.response?.data?.message ||
    error?.message ||
    "An unexpected error occurred";
  return new Error(message);
}

export default NotificationService;
