<template>
  <div>
    <div v-if="loading" class="w-full max-w-3xl mx-auto p-6">
      <Skeleton class="max-w-3xl rounded-lg h-150 w-full mx-auto" />
    </div>

    <div v-else>
      <TwoFactorDisableForm v-if="isTwoFactorEnabled" />
      <TwoFactorAuthentificationForm v-else />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";

import { useAuthStore } from "@/stores/auth.store";
import TwoFactorAuthentificationForm from "@/components/modules/account/TwoFactorAuthentificationForm.vue";
import { Skeleton } from "@/components/ui/skeleton";
import TwoFactorDisableForm from "@/components/modules/account/TwoFactorDisableForm.vue";

const authStore = useAuthStore();

const loading = computed(() => !authStore.user);

const isTwoFactorEnabled = computed(
  () => authStore.user?.isTwoFactorEnabled === true,
);
</script>
