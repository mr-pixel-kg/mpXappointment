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
  ImpersonationStatus,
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

  logout: async (accessToken: string): Promise<void> => {
    await apiClient.post(
      '/auth/logout',
      {},
      { headers: { Authorization: `Bearer ${accessToken}` } },
    );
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

  impersonate: async (userId: string): Promise<AuthResponse> => {
    const response = await apiClient.post<AuthResponse>(`/auth/impersonate/${userId}`);
    return response.data;
  },

  getImpersonation: async (): Promise<ImpersonationStatus> => {
    const response = await apiClient.get<ImpersonationStatus>('/auth/impersonation');
    return response.data;
  },

  stopImpersonation: async (): Promise<AuthResponse> => {
    const response = await apiClient.post<AuthResponse>('/auth/impersonation/stop');
    return response.data;
  },
};
