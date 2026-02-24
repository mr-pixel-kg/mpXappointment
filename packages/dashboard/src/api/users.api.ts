import { apiClient } from './index';
import type {
  User,
  UpdateUserDto,
  ChangePasswordDto,
  PaginatedResponse,
  AdminUserQueryDto,
  AdminUserResponseDto,
  AdminUserDetailResponseDto,
  AdminUpdateUserDto,
  AdminPasswordResetResponse,
  AdminInvalidateSessionsResponse,
} from '@/types';

export const usersApi = {
  getMe: async (): Promise<User> => {
    const response = await apiClient.get<User>('/users/me');
    return response.data;
  },

  updateMe: async (dto: UpdateUserDto): Promise<User> => {
    const response = await apiClient.patch<User>('/users/me', dto);
    return response.data;
  },

  changePassword: async (dto: ChangePasswordDto): Promise<void> => {
    await apiClient.patch('/users/me/password', dto);
  },

  deleteMe: async (password: string): Promise<void> => {
    await apiClient.delete('/users/me', { data: { password } });
  },

  uploadAvatar: async (file: File): Promise<User> => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await apiClient.post<User>('/users/me/avatar', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  deleteAvatar: async (): Promise<User> => {
    const response = await apiClient.delete<User>('/users/me/avatar');
    return response.data;
  },

  findAll: async (query?: AdminUserQueryDto): Promise<PaginatedResponse<AdminUserResponseDto>> => {
    const { data } = await apiClient.get<PaginatedResponse<AdminUserResponseDto>>('/users', {
      params: query,
    });
    return data;
  },

  findOne: async (userId: string): Promise<AdminUserDetailResponseDto> => {
    const { data } = await apiClient.get<AdminUserDetailResponseDto>(`/users/${userId}`);
    return data;
  },

  updateUser: async (userId: string, dto: AdminUpdateUserDto): Promise<User> => {
    const { data } = await apiClient.patch<User>(`/users/${userId}`, dto);
    return data;
  },

  deleteUser: async (userId: string): Promise<void> => {
    await apiClient.delete(`/users/${userId}`);
  },

  sendPasswordReset: async (userId: string): Promise<AdminPasswordResetResponse> => {
    const { data } = await apiClient.post<AdminPasswordResetResponse>(
      `/users/${userId}/send-password-reset`,
    );
    return data;
  },

  adminUploadAvatar: async (userId: string, file: File): Promise<User> => {
    const formData = new FormData();
    formData.append('file', file);
    const { data } = await apiClient.post<User>(`/users/${userId}/avatar`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return data;
  },

  adminDeleteAvatar: async (userId: string): Promise<User> => {
    const { data } = await apiClient.delete<User>(`/users/${userId}/avatar`);
    return data;
  },

  invalidateSessions: async (userId: string): Promise<AdminInvalidateSessionsResponse> => {
    const { data } = await apiClient.post<AdminInvalidateSessionsResponse>(
      `/users/${userId}/invalidate-sessions`,
    );
    return data;
  },
};
