import { defineStore } from "pinia";
import { computed, ref } from "vue";
import Cookie from "js-cookie";
import { toast } from "vue-sonner";

import router from "@/routers";
import AuthService, {
  SignInPayload,
  SignUpPayload,
  VerifyEmailPayload,
  RequestPasswordResetPayload,
  ResetPasswordPayload,
} from "@/services/auth.service";
import { User } from "@/services/user.service.ts";

interface LogoutOptions {
  silent?: boolean;
  type?: "success" | "error" | "info";
  message?: string;
}

export const useAuthStore = defineStore("auth", () => {
  const user = ref<User | null>(null);
  const token = ref<string | null>(Cookie.get("token") || null);

  const isAuthenticated = computed(() => !!token.value);

  async function login(payload: SignInPayload) {
    const response = await AuthService.signIn(payload);
    user.value = response.user;
    token.value = response.token;
    Cookie.set("token", response.token);
    await hydrate();
    return response;
  }

  async function register(payload: SignUpPayload) {
    return await AuthService.signUp(payload);
  }

  function logout({
    silent = true,
    type = "success",
    message = "Logged out successfully.",
  }: LogoutOptions = {}): void {
    Cookie.remove("token");
    user.value = null;
    token.value = null;
    router
      .push("/login")
      .then(() => {
        if (silent) return;
        toast[type](message);
      })
      .catch(() => {
        if (!silent) toast.error("Logout failed.");
      });
  }

  async function verifyEmail(payload: VerifyEmailPayload) {
    return await AuthService.verifyEmail(payload);
  }

  async function requestPasswordReset(payload: RequestPasswordResetPayload) {
    return await AuthService.requestPasswordReset(payload);
  }

  async function resetPassword(payload: ResetPasswordPayload) {
    return await AuthService.resetPassword(payload);
  }

  async function hydrate() {
    if (isAuthenticated.value) {
      try {
        user.value = await AuthService.fetchMe();
      } catch {
        logout();
      }
    }
  }

  return {
    user,
    token,
    isAuthenticated,
    login,
    register,
    verifyEmail,
    requestPasswordReset,
    resetPassword,
    logout,
    hydrate,
  };
});
