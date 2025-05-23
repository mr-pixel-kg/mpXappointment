import apiClient from "./client.ts";

import { Pfp } from "@/services/member.service.ts";

export interface User {
  id: string;
  pfp: Pfp | null;
  firstName: string;
  lastName: string;
  email: string;
  isTwoFactorEnabled: boolean;
}

export interface LoginResponse {
  user: User;
  token: string;
}
export interface RegisterResponse {
  message: string;
  id: string;
  email: string;
  firstName: string;
  lastName: string;
}

export interface LoginPayload {
  email: string;
  password: string;
  otp?: string;
}

export interface RegisterPayload {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
}

export async function login(
  payload: LoginPayload,
): Promise<LoginResponse | { requiresTwoFactor: boolean }> {
  const response = await apiClient.post<LoginResponse>("/auth/login", payload);
  return response.data;
}

export async function register(
  payload: RegisterPayload,
): Promise<RegisterResponse> {
  const response = await apiClient.post<RegisterResponse>(
    "/auth/register",
    payload,
  );
  return response.data;
}

export async function fetchMe(): Promise<User> {
  const response = await apiClient.get<User>("/auth/me");
  return response.data;
}
