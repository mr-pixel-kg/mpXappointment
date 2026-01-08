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
};
