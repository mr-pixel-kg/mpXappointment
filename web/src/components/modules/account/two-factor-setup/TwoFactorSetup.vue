<script setup lang="ts">
import { ref, onMounted, onUnmounted } from "vue";
import { toast } from "vue-sonner";
import { QrCode, Copy, Check } from "lucide-vue-next";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import UserService from "@/services/user.service.ts";
import { Skeleton } from "@/components/ui/skeleton";

const loading = ref(true);
const qrCodeUrl = ref<string | null>(null);
const secretText = ref("");
const secretCopied = ref(false);

async function fetchQRCode() {
  try {
    const { secret } = await UserService.get2FASecret();
    secretText.value = secret ?? "";

    const qrBlob = await UserService.get2FAQRCode();
    if (qrCodeUrl.value) URL.revokeObjectURL(qrCodeUrl.value);
    qrCodeUrl.value = URL.createObjectURL(qrBlob);
  } catch {
    toast.error("Failed to load QR code.");
  } finally {
    loading.value = false;
  }
}

async function copySecret() {
  try {
    await navigator.clipboard.writeText(secretText.value);
    secretCopied.value = true;
    toast.success("Secret copied!");
    setTimeout(() => (secretCopied.value = false), 2000);
  } catch {
    toast.error("Copy failed.");
  }
}

onMounted(fetchQRCode);
onUnmounted(() => {
  if (qrCodeUrl.value) URL.revokeObjectURL(qrCodeUrl.value);
});
</script>
<template>
  <div class="grid md:grid-cols-2 gap-8">
    <div class="space-y-4">
      <h3 class="flex items-center gap-2 font-semibold">
        <QrCode class="h-5 w-5" /> Scan QR Code
      </h3>
      <div
        class="flex justify-center p-6 bg-gray-50 rounded-lg border-2 border-dashed"
      >
        <template v-if="loading">
          <Skeleton class="w-48 h-48 rounded-lg" />
        </template>
        <img
          v-else-if="qrCodeUrl"
          :src="qrCodeUrl"
          alt="2FA QR"
          class="w-48 h-48 rounded-lg shadow-sm"
        />
      </div>
      <Alert>
        <AlertDescription class="text-sm">
          Scan with Google Authenticator, Authy, etc.
        </AlertDescription>
      </Alert>
    </div>

    <div class="space-y-4">
      <h3 class="flex items-center gap-2 font-semibold">
        <Copy class="h-5 w-5" /> Manual Entry
      </h3>
      <p class="text-sm text-muted-foreground">Enter this secret manually:</p>
      <div class="relative">
        <template v-if="loading">
          <Skeleton class="h-[88px] w-full rounded-lg" />
          <Skeleton class="h-8 w-8 absolute top-2 right-2 rounded-md" />
        </template>

        <template v-else>
          <div
            class="font-mono break-all text-sm bg-gray-50 p-4 rounded-lg border select-all relative"
          >
            <span
              class="block filter blur-xs hover:blur-none transition duration-300 ease-in-out cursor-pointer"
              title="Hover to reveal secret"
            >
              {{ secretText }}
            </span>
          </div>
          <Button
            size="sm"
            variant="outline"
            class="absolute top-2 right-2"
            @click="copySecret"
          >
            <Check v-if="secretCopied" class="h-4 w-4 text-green-600" />
            <Copy v-else class="h-4 w-4" />
          </Button>
        </template>
      </div>
      <Alert>
        <AlertDescription class="text-sm">
          Store it safely in case you lose access to your app.
        </AlertDescription>
      </Alert>
    </div>
  </div>
</template>
