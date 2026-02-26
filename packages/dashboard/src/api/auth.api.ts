import { apiClient } from './index';
import type {
  LoginDto,
  RegisterDto,
  AuthResponse,
  MessageResponse,
  VerifyEmailDto,
  ResendVerificationDto,
  ForgotPasswordDto,
  ResetPasswordDto,
  Verify2faDto,
} from '@/types';

export const authApi = {
  login: async (dto: LoginDto): Promise<AuthResponse> => {
    const response = await apiClient.post<AuthResponse>('/auth/login', dto);
    return response.data;
  },

  register: async (dto: RegisterDto): Promise<MessageResponse> => {
    const response = await apiClient.post<MessageResponse>('/auth/register', dto);
    return response.data;
  },

  refresh: async (refreshToken: string): Promise<AuthResponse> => {
    const response = await apiClient.post<AuthResponse>(
      '/auth/refresh',
      {},
      { headers: { Authorization: `Bearer ${refreshToken}` } },
    );
    return response.data;
  },

  logout: async (): Promise<void> => {
    await apiClient.post('/auth/logout');
  },

  logoutAll: async (): Promise<void> => {
    await apiClient.post('/auth/logout-all');
  },

  verifyEmail: async (dto: VerifyEmailDto): Promise<MessageResponse> => {
    const response = await apiClient.post<MessageResponse>('/auth/verify-email', dto);
    return response.data;
  },

  resendVerification: async (dto: ResendVerificationDto): Promise<MessageResponse> => {
    const response = await apiClient.post<MessageResponse>('/auth/resend-verification', dto);
    return response.data;
  },

  forgotPassword: async (dto: ForgotPasswordDto): Promise<MessageResponse> => {
    const response = await apiClient.post<MessageResponse>('/auth/forgot-password', dto);
    return response.data;
  },

  resetPassword: async (dto: ResetPasswordDto): Promise<MessageResponse> => {
    const response = await apiClient.post<MessageResponse>('/auth/reset-password', dto);
    return response.data;
  },

  verify2fa: async (dto: Verify2faDto): Promise<AuthResponse> => {
    const response = await apiClient.post<AuthResponse>('/auth/2fa/verify', dto);
    return response.data;
  },
};
