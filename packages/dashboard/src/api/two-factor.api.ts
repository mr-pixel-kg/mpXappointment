import { apiClient } from './index';
import type {
  TwoFactorStatusResponse,
  SetupTotpResponse,
  SetupEmailResponse,
  BackupCodesResponse,
  Verify2faSetupDto,
  PasswordConfirmDto,
  MessageResponse,
} from '@/types';

export const twoFactorApi = {
  getStatus: async (): Promise<TwoFactorStatusResponse> => {
    const response = await apiClient.get<TwoFactorStatusResponse>('/auth/2fa/status');
    return response.data;
  },

  setupTotp: async (): Promise<SetupTotpResponse> => {
    const response = await apiClient.post<SetupTotpResponse>('/auth/2fa/setup/totp');
    return response.data;
  },

  verifyTotpSetup: async (dto: Verify2faSetupDto): Promise<BackupCodesResponse> => {
    const response = await apiClient.post<BackupCodesResponse>('/auth/2fa/setup/totp/verify', dto);
    return response.data;
  },

  setupEmail: async (): Promise<SetupEmailResponse> => {
    const response = await apiClient.post<SetupEmailResponse>('/auth/2fa/setup/email');
    return response.data;
  },

  verifyEmailSetup: async (dto: Verify2faSetupDto): Promise<BackupCodesResponse> => {
    const response = await apiClient.post<BackupCodesResponse>('/auth/2fa/setup/email/verify', dto);
    return response.data;
  },

  disable: async (dto: PasswordConfirmDto): Promise<MessageResponse> => {
    const response = await apiClient.post<MessageResponse>('/auth/2fa/disable', dto);
    return response.data;
  },

  regenerateBackupCodes: async (dto: PasswordConfirmDto): Promise<BackupCodesResponse> => {
    const response = await apiClient.post<BackupCodesResponse>(
      '/auth/2fa/backup-codes/regenerate',
      dto,
    );
    return response.data;
  },
};
