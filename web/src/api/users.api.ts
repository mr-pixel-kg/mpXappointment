import { apiClient } from './index';
import type { User, UpdateUserDto, ChangePasswordDto } from '@/types';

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
};
