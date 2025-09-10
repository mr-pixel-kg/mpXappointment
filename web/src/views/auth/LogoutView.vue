<script setup lang="ts">
import { useAuthStore } from "@/stores/auth.store.ts";

const authStore = useAuthStore();

authStore.logout({ silent: false, type: "success", message: "Logged out" });
</script>

<template>
  <div>Logging out...</div>
</template>
