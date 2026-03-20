<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useI18n } from 'vue-i18n';
import { toast } from 'vue-sonner';
import QRCode from 'qrcode';
import {
  Loader2,
  Shield,
  ShieldCheck,
  Smartphone,
  Mail,
  Copy,
  KeyRound,
  RefreshCw,
} from 'lucide-vue-next';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { InputOTP, InputOTPGroup, InputOTPSlot } from '@/components/ui/input-otp';
import { Skeleton } from '@/components/ui/skeleton';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Field, FieldLabel } from '@/components/ui/field';
import { twoFactorApi } from '@/api/two-factor.api';
import { usersApi } from '@/api/users.api';
import { useAuthStore } from '@/stores/auth.store';
import { getApiErrorMessage } from '@/utils/error';
import type { TwoFactorStatusResponse } from '@/types';

const { t } = useI18n();
const authStore = useAuthStore();

type Step = 'loading' | 'disabled' | 'setup-totp' | 'setup-email' | 'backup-codes' | 'enabled';

const step = ref<Step>('loading');
const status = ref<TwoFactorStatusResponse | null>(null);
const isSubmitting = ref(false);

const qrCodeDataUrl = ref('');
const totpSecret = ref('');
const setupToken = ref('');
const otpCode = ref('');
const backupCodes = ref<string[]>([]);

const showDisableDialog = ref(false);
const showRegenerateDialog = ref(false);
const dialogPassword = ref('');

onMounted(loadStatus);

async function loadStatus() {
  step.value = 'loading';
  try {
    status.value = await twoFactorApi.getStatus();
    step.value = status.value.enabled ? 'enabled' : 'disabled';
  } catch (error) {
    toast.error(getApiErrorMessage(error, t('settings.messages.twoFactorStatusError')));
    step.value = 'disabled';
  }
}

function extractSecretFromUri(uri: string): string {
  return uri.match(/secret=([A-Z2-7]+)/i)?.[1] ?? '';
}

async function startTotpSetup() {
  isSubmitting.value = true;
  try {
    const response = await twoFactorApi.setupTotp();
    setupToken.value = response.setupToken;
    totpSecret.value = extractSecretFromUri(response.uri);
    qrCodeDataUrl.value = await QRCode.toDataURL(response.uri, { width: 200, margin: 2 });
    otpCode.value = '';
    step.value = 'setup-totp';
  } catch (error) {
    toast.error(getApiErrorMessage(error, t('settings.messages.twoFactorEnableError')));
  } finally {
    isSubmitting.value = false;
  }
}

async function startEmailSetup() {
  isSubmitting.value = true;
  try {
    const response = await twoFactorApi.setupEmail();
    setupToken.value = response.setupToken;
    otpCode.value = '';
    step.value = 'setup-email';
  } catch (error) {
    toast.error(getApiErrorMessage(error, t('settings.messages.twoFactorEnableError')));
  } finally {
    isSubmitting.value = false;
  }
}

async function verifySetupCode() {
  if (otpCode.value.length !== 6 || isSubmitting.value) return;
  isSubmitting.value = true;
  try {
    const verifyFn =
      step.value === 'setup-totp' ? twoFactorApi.verifyTotpSetup : twoFactorApi.verifyEmailSetup;
    const response = await verifyFn({ setupToken: setupToken.value, code: otpCode.value });
    backupCodes.value = response.backupCodes;
    toast.success(t('settings.messages.twoFactorEnabled'));
    authStore.user = await usersApi.getMe();
    step.value = 'backup-codes';
  } catch (error) {
    toast.error(getApiErrorMessage(error, t('settings.messages.twoFactorVerifyError')));
  } finally {
    isSubmitting.value = false;
  }
}

function handleOtpComplete(code: string) {
  otpCode.value = code;
  verifySetupCode();
}

async function handleDisable() {
  if (!dialogPassword.value || isSubmitting.value) return;
  isSubmitting.value = true;
  try {
    await twoFactorApi.disable({ password: dialogPassword.value });
    toast.success(t('settings.messages.twoFactorDisabled'));
    showDisableDialog.value = false;
    dialogPassword.value = '';
    authStore.user = await usersApi.getMe();
    await loadStatus();
  } catch (error) {
    toast.error(getApiErrorMessage(error, t('settings.messages.twoFactorDisableError')));
  } finally {
    isSubmitting.value = false;
  }
}

async function handleRegenerateBackupCodes() {
  if (!dialogPassword.value || isSubmitting.value) return;
  isSubmitting.value = true;
  try {
    const response = await twoFactorApi.regenerateBackupCodes({ password: dialogPassword.value });
    backupCodes.value = response.backupCodes;
    toast.success(t('settings.messages.backupCodesRegenerated'));
    showRegenerateDialog.value = false;
    dialogPassword.value = '';
    step.value = 'backup-codes';
  } catch (error) {
    toast.error(getApiErrorMessage(error, t('settings.messages.backupCodesRegenerateError')));
  } finally {
    isSubmitting.value = false;
  }
}

async function copyBackupCodes() {
  await navigator.clipboard.writeText(backupCodes.value.join('\n'));
  toast.success(t('settings.twoFactor.backupCodes.copied'));
}

function openDisableDialog() {
  dialogPassword.value = '';
  showDisableDialog.value = true;
}

function openRegenerateDialog() {
  dialogPassword.value = '';
  showRegenerateDialog.value = true;
}
</script>

<template>
  <div class="space-y-4">
    <div
      v-if="step === 'loading'"
      class="space-y-3"
    >
      <Skeleton class="h-5 w-48" />
      <Skeleton class="h-10 w-full" />
    </div>

    <div
      v-else-if="step === 'disabled'"
      class="space-y-4"
    >
      <div class="flex items-center gap-2">
        <Shield class="text-muted-foreground h-5 w-5" />
        <Badge variant="secondary">
          {{ t('settings.twoFactor.disabled') }}
        </Badge>
      </div>
      <p class="text-muted-foreground text-sm">
        {{ t('settings.twoFactor.chooseMethod') }}
      </p>
      <div class="flex flex-col gap-2 sm:flex-row">
        <Button
          variant="outline"
          :disabled="isSubmitting"
          @click="startTotpSetup"
        >
          <Loader2
            v-if="isSubmitting"
            class="animate-spin"
          />
          <Smartphone
            v-else
            class="h-4 w-4"
          />
          {{ t('settings.twoFactor.methodTotp') }}
        </Button>
        <Button
          variant="outline"
          :disabled="isSubmitting"
          @click="startEmailSetup"
        >
          <Loader2
            v-if="isSubmitting"
            class="animate-spin"
          />
          <Mail
            v-else
            class="h-4 w-4"
          />
          {{ t('settings.twoFactor.methodEmail') }}
        </Button>
      </div>
    </div>

    <div
      v-else-if="step === 'setup-totp' || step === 'setup-email'"
      class="space-y-4"
    >
      <p class="text-muted-foreground text-sm">
        {{
          step === 'setup-totp'
            ? t('settings.twoFactor.setupTotp.description')
            : t('settings.twoFactor.setupEmail.description')
        }}
      </p>
      <div
        v-if="step === 'setup-totp'"
        class="flex flex-col items-center gap-4"
      >
        <div class="rounded-lg border bg-white p-2">
          <img
            :src="qrCodeDataUrl"
            :alt="t('settings.twoFactor.setupTotp.scanQrCode')"
          >
        </div>
        <div class="text-center">
          <p class="text-muted-foreground mb-1 text-xs">
            {{ t('settings.twoFactor.setupTotp.manualEntry') }}
          </p>
          <code class="bg-muted rounded px-2 py-1 font-mono text-sm select-all">{{
            totpSecret
          }}</code>
        </div>
      </div>
      <Field>
        <FieldLabel>
          {{
            step === 'setup-totp'
              ? t('settings.twoFactor.setupTotp.enterCode')
              : t('settings.twoFactor.setupEmail.enterCode')
          }}
        </FieldLabel>
        <div class="flex justify-center">
          <InputOTP
            v-model="otpCode"
            :maxlength="6"
            :disabled="isSubmitting"
            @complete="handleOtpComplete"
          >
            <InputOTPGroup>
              <InputOTPSlot
                v-for="i in 6"
                :key="i"
                :index="i - 1"
              />
            </InputOTPGroup>
          </InputOTP>
        </div>
      </Field>
      <div class="flex gap-2">
        <Button
          variant="outline"
          @click="loadStatus"
        >
          {{ t('common.actions.cancel') }}
        </Button>
        <Button
          :disabled="otpCode.length !== 6 || isSubmitting"
          @click="verifySetupCode"
        >
          <Loader2
            v-if="isSubmitting"
            class="animate-spin"
          />
          {{ t('common.actions.confirm') }}
        </Button>
      </div>
    </div>

    <div
      v-else-if="step === 'backup-codes'"
      class="space-y-4"
    >
      <p class="text-muted-foreground text-sm">
        {{ t('settings.twoFactor.backupCodes.description') }}
      </p>
      <div class="bg-muted rounded-lg p-4">
        <div class="grid grid-cols-2 gap-2">
          <code
            v-for="code in backupCodes"
            :key="code"
            class="font-mono text-sm"
          >
            {{ code }}
          </code>
        </div>
      </div>
      <div class="flex gap-2">
        <Button
          variant="outline"
          @click="copyBackupCodes"
        >
          <Copy class="h-4 w-4" />
          {{ t('settings.twoFactor.backupCodes.copy') }}
        </Button>
        <Button @click="loadStatus">
          {{ t('settings.twoFactor.backupCodes.done') }}
        </Button>
      </div>
    </div>

    <div
      v-else-if="step === 'enabled'"
      class="space-y-4"
    >
      <div class="flex items-center gap-2">
        <ShieldCheck class="h-5 w-5 text-green-600 dark:text-green-400" />
        <Badge
          variant="secondary"
          class="border-green-500/50 bg-green-500/10 text-green-600 dark:text-green-400"
        >
          {{ t('settings.twoFactor.enabled') }}
        </Badge>
      </div>
      <div class="text-muted-foreground space-y-1 text-sm">
        <p v-if="status?.method">
          {{ t('settings.twoFactor.method') }}:
          {{
            status.method === 'totp'
              ? t('settings.twoFactor.methodTotp')
              : t('settings.twoFactor.methodEmail')
          }}
        </p>
        <p v-if="status?.enabledAt">
          {{
            t('settings.twoFactor.enabledSince', {
              date: new Date(status.enabledAt).toLocaleDateString(),
            })
          }}
        </p>
        <p>
          {{
            t('settings.twoFactor.backupCodesRemaining', {
              count: status?.backupCodesRemaining ?? 0,
            })
          }}
        </p>
      </div>
      <div class="flex flex-col gap-2 sm:flex-row">
        <Button
          variant="outline"
          @click="openRegenerateDialog"
        >
          <RefreshCw class="h-4 w-4" />
          {{ t('settings.twoFactor.backupCodes.title') }}
        </Button>
        <Button
          variant="destructive"
          @click="openDisableDialog"
        >
          <KeyRound class="h-4 w-4" />
          {{ t('common.actions.delete') }}
        </Button>
      </div>
    </div>

    <AlertDialog v-model:open="showDisableDialog">
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{{ t('settings.twoFactor.disable.title') }}</AlertDialogTitle>
          <AlertDialogDescription>
            {{ t('settings.twoFactor.disable.description') }}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <Field>
          <FieldLabel>{{ t('settings.twoFactor.disable.passwordLabel') }}</FieldLabel>
          <Input
            v-model="dialogPassword"
            type="password"
            :placeholder="t('settings.twoFactor.disable.passwordPlaceholder')"
          />
        </Field>
        <AlertDialogFooter>
          <AlertDialogCancel>{{ t('common.actions.cancel') }}</AlertDialogCancel>
          <AlertDialogAction
            class="bg-destructive hover:bg-destructive/90 text-white"
            :disabled="!dialogPassword || isSubmitting"
            @click.prevent="handleDisable"
          >
            <Loader2
              v-if="isSubmitting"
              class="animate-spin"
            />
            {{ t('common.actions.confirm') }}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>

    <AlertDialog v-model:open="showRegenerateDialog">
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{{ t('settings.twoFactor.regenerate.title') }}</AlertDialogTitle>
          <AlertDialogDescription>
            {{ t('settings.twoFactor.regenerate.description') }}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <Field>
          <FieldLabel>{{ t('settings.twoFactor.regenerate.passwordLabel') }}</FieldLabel>
          <Input
            v-model="dialogPassword"
            type="password"
            :placeholder="t('settings.twoFactor.regenerate.passwordPlaceholder')"
          />
        </Field>
        <AlertDialogFooter>
          <AlertDialogCancel>{{ t('common.actions.cancel') }}</AlertDialogCancel>
          <AlertDialogAction
            :disabled="!dialogPassword || isSubmitting"
            @click.prevent="handleRegenerateBackupCodes"
          >
            <Loader2
              v-if="isSubmitting"
              class="animate-spin"
            />
            {{ t('common.actions.confirm') }}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </div>
</template>
