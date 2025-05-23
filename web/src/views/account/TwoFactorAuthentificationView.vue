<template>
  <div>
    <TwoFactorAuthentificationForm v-if="!authStore?.user?.isTwoFactorEnabled && authStore.user" />
    <button
      v-else-if="authStore?.user?.isTwoFactorEnabled"
      class="px-4 py-2 bg-red-500 text-white rounded hover:bg-red-600 transition"
      @click="disable2FA"
    >
      Disable 2FA
    </button>
  </div>
</template>

<script setup>
import { useAuthStore } from "@/stores/auth.store.js";
import TwoFactorAuthentificationForm from "@/components/modules/account/TwoFactorAuthentificationForm.vue";
import { UserService } from "@/services";
import router from "@/routers";

const authStore = useAuthStore();

function disable2FA() {
  UserService.disable2FA();
  router.go(0);
}
</script>
