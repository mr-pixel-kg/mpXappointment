<script setup lang="ts">
import { ref, onUnmounted } from "vue";
import { useForm } from "vee-validate";
import * as z from "zod";
import { toTypedSchema } from "@vee-validate/zod";
import { toast } from "vue-sonner";
import {
  Check,
  Copy,
  QrCode,
  Shield,
  ArrowLeft,
  ArrowRight,
} from "lucide-vue-next";

import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  CardFooter,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { UserService } from "@/services";

const currentStep = ref(1);
const qrCodeUrl = ref<string | null>(null);
const secretText = ref("");
const loading = ref(false);
const isEnabled = ref(false);
const secretCopied = ref(false);

const formSchema = toTypedSchema(
  z.object({
    token: z.string().length(6, "Token must be 6 digits"),
  }),
);

const form = useForm({ validationSchema: formSchema });
const { handleSubmit, isSubmitting } = form;

async function fetchQRCode() {
  loading.value = true;
  try {
    const secretRes = await UserService.get2FASecret();
    secretText.value = secretRes.secret ?? "";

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
  if (!secretText.value) return;
  try {
    await navigator.clipboard.writeText(secretText.value);
    secretCopied.value = true;
    toast.success("Secret copied to clipboard!");
    setTimeout(() => (secretCopied.value = false), 2000);
  } catch {
    toast.error("Failed to copy secret.");
  }
}

function nextStep() {
  if (!loading.value && currentStep.value < 2) currentStep.value++;
}

function prevStep() {
  if (currentStep.value > 1) currentStep.value--;
}

const onEnable2FA = handleSubmit(async ({ token }) => {
  try {
    await UserService.enable2FA(token);
    toast.success("Two-Factor Authentication enabled successfully!");
    isEnabled.value = true;
  } catch {
    toast.error("Invalid 2FA token. Please try again.");
  }
});

async function disable2FA() {
  try {
    await UserService.disable2FA();
    toast.success("Two-Factor Authentication disabled.");
    isEnabled.value = false;
    currentStep.value = 1;
  } catch {
    toast.error("Failed to disable 2FA.");
  }
}

onUnmounted(() => {
  if (qrCodeUrl.value) URL.revokeObjectURL(qrCodeUrl.value);
});

fetchQRCode();
</script>

<template>
  <div class="w-full max-w-3xl mx-auto p-6">
    <Card class="shadow-lg">
      <CardHeader class="text-center space-y-4">
        <div class="flex items-center justify-center gap-2">
          <Shield class="h-6 w-6 text-green-600" />
          <CardTitle class="text-3xl font-bold"
            >Two-Factor Authentication</CardTitle
          >
        </div>
        <div class="flex items-center justify-center gap-4">
          <div class="flex items-center gap-2">
            <Badge
              :variant="currentStep === 1 ? 'default' : 'secondary'"
              class="h-8 w-8 rounded-full p-0 flex items-center justify-center"
            >
              1
            </Badge>
            <span class="text-sm font-medium">Setup</span>
          </div>
          <Separator class="w-30!" />
          <div class="flex items-center gap-2">
            <Badge
              :variant="currentStep === 2 ? 'default' : 'secondary'"
              class="h-8 w-8 rounded-full p-0 flex items-center justify-center"
            >
              2
            </Badge>
            <span class="text-sm font-medium">Verify</span>
          </div>
        </div>
      </CardHeader>

      <CardContent class="space-y-6">
        <section v-if="currentStep === 1" class="space-y-6">
          <div v-if="loading" class="flex items-center justify-center py-12">
            <div class="text-center space-y-4">
              <div
                class="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full mx-auto"
              ></div>
              <p class="text-muted-foreground">Loading 2FA setup...</p>
            </div>
          </div>

          <div v-else class="grid md:grid-cols-2 gap-8">
            <div class="space-y-4">
              <div class="flex items-center gap-2 mb-3">
                <QrCode class="h-5 w-5" />
                <h3 class="font-semibold">Scan QR Code</h3>
              </div>
              <div
                class="flex justify-center p-6 bg-gray-50 rounded-lg border-2 border-dashed"
              >
                <img
                  v-if="qrCodeUrl"
                  :src="qrCodeUrl"
                  alt="2FA QR Code"
                  class="w-48 h-48 rounded-lg shadow-sm"
                />
              </div>
              <Alert>
                <AlertDescription class="text-sm">
                  Use your authenticator app (Google Authenticator, Authy, etc.)
                  to scan this QR code.
                </AlertDescription>
              </Alert>
            </div>

            <div class="space-y-4">
              <div class="flex items-center gap-2 mb-3">
                <Copy class="h-5 w-5" />
                <h3 class="font-semibold">Manual Entry</h3>
              </div>
              <p class="text-sm text-muted-foreground">
                Can't scan? Enter this secret key manually:
              </p>
              <div class="relative">
                <div
                  class="font-mono text-sm break-all bg-gray-50 p-4 rounded-lg border select-all"
                >
                  {{ secretText || "Loading..." }}
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  class="absolute top-2 right-2"
                  aria-label="Copy secret key"
                  @click="copySecret"
                >
                  <Check v-if="secretCopied" class="h-4 w-4 text-green-600" />
                  <Copy v-else class="h-4 w-4" />
                </Button>
              </div>
              <Alert>
                <AlertDescription class="text-sm">
                  Save this secret key in a secure location as backup. You'll
                  need it if you lose access to your authenticator app.
                </AlertDescription>
              </Alert>
            </div>
          </div>
        </section>

        <section v-if="currentStep === 2" class="space-y-6 max-w-sm mx-auto">
          <div class="text-center space-y-2">
            <div
              class="w-22 h-22 bg-green-100 rounded-lg flex items-center justify-center mx-auto"
            >
              <Shield class="h-10 w-10 text-green-600" />
            </div>
            <p class="text-muted-foreground">
              Enter the 6-digit verification code from your authenticator app
            </p>
          </div>

          <form class="space-y-4" @submit.prevent="onEnable2FA">
            <FormField v-slot="{ componentField }" name="token">
              <FormItem>
                <FormLabel class="text-center block"
                  >Verification Code</FormLabel
                >
                <FormControl>
                  <Input
                    type="text"
                    v-bind="componentField"
                    autocomplete="one-time-code"
                    placeholder="000000"
                    class="text-center text-2xl font-mono tracking-widest h-14"
                    maxlength="6"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            </FormField>

            <Button type="submit" class="w-full h-12" :disabled="isSubmitting">
              <Check v-if="!isSubmitting" class="h-4 w-4 mr-2" />
              <div
                v-if="isSubmitting"
                class="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full mr-2"
              ></div>
              {{ isSubmitting ? "Verifying..." : "Enable 2FA" }}
            </Button>
          </form>
        </section>
      </CardContent>

      <CardFooter class="flex justify-between">
        <Button variant="ghost" :disabled="currentStep === 1" @click="prevStep">
          <ArrowLeft class="h-4 w-4 mr-2" />
          Back
        </Button>

        <div class="flex gap-2">
          <Button
            v-if="currentStep === 1"
            variant="outline"
            :disabled="loading"
            @click="nextStep"
          >
            Next
            <ArrowRight class="h-4 w-4 ml-2" />
          </Button>

          <Button v-if="isEnabled" variant="destructive" @click="disable2FA">
            Disable 2FA
          </Button>
        </div>
      </CardFooter>
    </Card>
  </div>
</template>
