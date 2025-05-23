import { defineStore } from "pinia";
import { computed, ref } from "vue";
import Cookie from "js-cookie";
import { toast } from "vue-sonner";

interface LogoutOptions {
  silent?: boolean;
  type?: "success" | "error" | "info";
  message?: string;
}

import router from "@/routers";
import { AuthService } from "@/services";

export const useAuthStore = defineStore("auth", () => {
  const user = ref<AuthService.User | null>(null);
  const token = ref<string | null>(Cookie.get("token") || null);

  const isAuthenticated = computed(() => !!token.value);

  async function login(payload: AuthService.LoginPayload) {
    const response = await AuthService.login(payload);
    if ("user" in response && response.user) {
      user.value = response.user;
      token.value = response.token;
      Cookie.set("token", response.token);
    }
    return response;
  }

  async function register(payload: AuthService.RegisterPayload) {
    return await AuthService.register(payload);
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
        if (type === "success") toast.success(message);
        else if (type === "error") toast.error(message);
        else toast.info(message);
      })
      .catch(() => {
        if (!silent) toast.error("Logout failed.");
      });
  }

  async function hydrate() {
    if (isAuthenticated.value) {
      try {
        const fetchedUser = await AuthService.fetchMe();
        if (isAuthenticated.value && fetchedUser) {
          user.value = fetchedUser;
        }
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
    logout,
    hydrate,
  };
});
