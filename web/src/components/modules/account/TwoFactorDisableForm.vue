<script setup lang="ts">
import { ref } from "vue";
import { Shield } from "lucide-vue-next";
import { toast } from "vue-sonner";

import { Card, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import UserService from "@/services/user.service";
import ConfirmDialogDelete from "@/components/common/ConfirmDialogDelete.vue";
import { useAuthStore } from "@/stores/auth.store.ts";
const authStore = useAuthStore();
const isSubmitting = ref(false);
const isDialogOpen = ref(false);

function openDialog() {
  isDialogOpen.value = true;
}

async function disableTwoFactor() {
  isSubmitting.value = true;
  try {
    await UserService.disable2FA();
    await authStore.hydrate();

    toast.success("Two-Factor Authentication has been disabled.");
  } catch (error) {
    console.error("Failed to disable 2FA:", error);
    toast.error("Failed to disable Two-Factor Authentication.");
  } finally {
    isSubmitting.value = false;
  }
  isDialogOpen.value = false;
}

function onCancel() {
  isDialogOpen.value = false;
}
</script>

<template>
  <div class="w-full max-w-3xl mx-auto p-6">
    <Card class="shadow-lg h-150">
      <CardHeader class="text-center space-y-4">
        <div class="flex items-center justify-center gap-2">
          <Shield class="h-6 w-6 text-red-600" />
          <CardTitle class="text-2xl font-bold"
            >Disable Two-Factor Authentication</CardTitle
          >
        </div>
      </CardHeader>

      <CardFooter class="flex justify-center">
        <Button
          variant="destructive"
          :loading="isSubmitting"
          @click="openDialog"
        >
          Disable 2FA
        </Button>
      </CardFooter>
    </Card>

    <ConfirmDialogDelete
      :open="isDialogOpen"
      title="Confirm Disable 2FA"
      message="Are you sure you want to disable two-factor authentication? This will reduce your account security."
      confirm-text="Disable"
      cancel-text="Cancel"
      @update:open="(val) => (isDialogOpen = val)"
      @confirm="disableTwoFactor"
      @cancel="onCancel"
    />
  </div>
</template>
