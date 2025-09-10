import apiClient from "./client.ts";

import { User } from "@/services/user.service.ts";

export interface SignInPayload {
  email: string;
  password: string;
  deviceInfo?: {
    userAgent?: string;
    language?: string;
    platform?: string;
    screenResolution?: string;
    timezone?: string;
    fingerprint?: string;
  };
}

export interface SignUpPayload {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
}

export interface SignInResponse {
  user: User;
  token: string;
}

export interface SignUpResponse {
  message: string;
  id: string;
  email: string;
  firstName: string;
  lastName: string;
}

export interface VerifyEmailPayload {
  token: string;
}

export interface VerifyEmailResponse {
  message: string;
}

export interface RequestPasswordResetPayload {
  email: string;
}

export interface RequestPasswordResetResponse {
  message: string;
}

export interface ResetPasswordPayload {
  token: string;
  password: string;
}

export interface ResetPasswordResponse {
  message: string;
}

const AuthService = {
  async signIn(payload: SignInPayload): Promise<SignInResponse> {
    try {
      const response = await apiClient.post<SignInResponse>(
        "/auth/sign-in",
        payload,
      );
      return response.data;
    } catch (error: any) {
      throw formatApiError(error);
    }
  },

  async signUp(payload: SignUpPayload): Promise<SignUpResponse> {
    try {
      const response = await apiClient.post<SignUpResponse>(
        "/auth/sign-up",
        payload,
      );
      return response.data;
    } catch (error: any) {
      throw formatApiError(error);
    }
  },

  async fetchMe(): Promise<User> {
    try {
      const response = await apiClient.get<User>("/auth/me");
      return response.data;
    } catch (error: any) {
      throw formatApiError(error);
    }
  },

  async verifyEmail(payload: VerifyEmailPayload): Promise<VerifyEmailResponse> {
    try {
      const response = await apiClient.post<VerifyEmailResponse>(
        "/auth/verify-email",
        payload,
      );
      return response.data;
    } catch (error: any) {
      throw formatApiError(error);
    }
  },

  async requestPasswordReset(
    payload: RequestPasswordResetPayload,
  ): Promise<RequestPasswordResetResponse> {
    try {
      const response = await apiClient.post<RequestPasswordResetResponse>(
        "/auth/request-password-reset",
        payload,
      );
      return response.data;
    } catch (error: any) {
      throw formatApiError(error);
    }
  },

  async resetPassword(
    payload: ResetPasswordPayload,
  ): Promise<ResetPasswordResponse> {
    try {
      const response = await apiClient.post<ResetPasswordResponse>(
        "/auth/reset-password",
        payload,
      );
      return response.data;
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

export default AuthService;
