import type { User, UserImpersonatorDto } from './user.types';

export interface LoginDto {
  email: string;
  password: string;
  deviceToken?: string;
  rememberDevice?: boolean;
}

export interface RegisterDto {
  username: string;
  email: string;
  password: string;
  firstName?: string;
  lastName?: string;
}

export type TwoFactorMethod = 'totp' | 'email';

export interface AuthResponse {
  accessToken?: string;
  refreshToken?: string;
  expiresIn?: number;
  user?: User;
  deviceToken?: string;
  twoFactorRequired?: boolean;
  challengeToken?: string;
  twoFactorMethod?: TwoFactorMethod;
}

export interface ImpersonationStatus {
  active: boolean;
  impersonator: UserImpersonatorDto | null;
  expiresAt: string | null;
}

export interface MessageResponse {
  message: string;
}

export interface VerifyEmailDto {
  token: string;
}

export interface ResendVerificationDto {
  email: string;
}

export interface ForgotPasswordDto {
  email: string;
}

export interface ResetPasswordDto {
  token: string;
  newPassword: string;
}

export interface Verify2faDto {
  challengeToken: string;
  code: string;
  method: TwoFactorMethod | 'backup';
  rememberDevice?: boolean;
}

export interface TwoFactorStatusResponse {
  enabled: boolean;
  method?: TwoFactorMethod;
  enabledAt?: string;
  backupCodesRemaining: number;
}

export interface SetupTotpResponse {
  uri: string;
  setupToken: string;
}

export interface SetupEmailResponse {
  setupToken: string;
  message: string;
}

export interface BackupCodesResponse {
  backupCodes: string[];
}

export interface Verify2faSetupDto {
  setupToken: string;
  code: string;
}

export interface PasswordConfirmDto {
  password: string;
}
