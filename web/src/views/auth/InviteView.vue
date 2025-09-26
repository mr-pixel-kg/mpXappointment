<template>
  <div class="w-screen h-screen flex items-center justify-center">
    <div class="text-center">
      <Loader2 class="w-8 h-8 animate-spin mx-auto mb-4" />
      <p class="text-muted-foreground">Processing invitation...</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted } from "vue";
import { useRoute, useRouter } from "vue-router";
import { Loader2 } from "lucide-vue-next";

import { useAuthStore } from "@/stores/auth.store";
import { useInviteStore } from "@/stores/invite.store";

const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();
const inviteStore = useInviteStore();

onMounted(async () => {
  const identifier = route.params.identifier as string;

  if (!identifier) {
    await router.push({ name: "Login" });
    return;
  }

  await authStore.hydrate();

  if (authStore.isAuthenticated) {
    inviteStore.setInvite(identifier);
    await router.push({ name: "Dashboard" });
  } else {
    await router.push({
      name: "Login",
      query: { invite: identifier },
    });
  }
});
</script>
