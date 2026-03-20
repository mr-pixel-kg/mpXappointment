<script setup lang="ts">
import { ref, computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { Loader2, ArrowLeft } from 'lucide-vue-next';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { InputOTP, InputOTPGroup, InputOTPSlot } from '@/components/ui/input-otp';
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field';
import AuthFormHeader from './AuthFormHeader.vue';
import type { TwoFactorMethod, Verify2faDto } from '@/types';

const { t } = useI18n();

const props = defineProps<{
  challengeToken: string;
  method: TwoFactorMethod;
  isLoading?: boolean;
}>();

const emit = defineEmits<{
  submit: [dto: Verify2faDto];
  back: [];
}>();

const otpCode = ref('');
const backupCode = ref('');
const useBackup = ref(false);
const rememberDevice = ref(false);

const canSubmit = computed(() => {
  if (useBackup.value) return backupCode.value.length >= 8;
  return otpCode.value.length === 6;
});

function handleOtpComplete(code: string) {
  otpCode.value = code;
  submitCode();
}

function submitCode() {
  if (!canSubmit.value || props.isLoading) return;
  emit('submit', {
    challengeToken: props.challengeToken,
    code: useBackup.value ? backupCode.value : otpCode.value,
    method: useBackup.value ? 'backup' : props.method,
    rememberDevice: rememberDevice.value,
  });
}

function toggleBackup() {
  useBackup.value = !useBackup.value;
  otpCode.value = '';
  backupCode.value = '';
}
</script>

<template>
  <form
    class="flex flex-col"
    @submit.prevent="submitCode"
  >
    <FieldGroup class="gap-4">
      <AuthFormHeader
        :title="t('auth.twoFactor.title')"
        :description="t('auth.twoFactor.description')"
      />

      <template v-if="!useBackup">
        <Field>
          <FieldLabel>{{ t('auth.twoFactor.codeLabel') }}</FieldLabel>
          <div class="flex justify-center">
            <InputOTP
              v-model="otpCode"
              :maxlength="6"
              :disabled="props.isLoading"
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
      </template>

      <template v-else>
        <Field>
          <FieldLabel>{{ t('auth.twoFactor.codeLabel') }}</FieldLabel>
          <Input
            v-model="backupCode"
            :placeholder="t('auth.twoFactor.backupCodePlaceholder')"
            :disabled="props.isLoading"
            class="text-center font-mono tracking-widest"
            maxlength="8"
          />
        </Field>
      </template>

      <div class="flex items-center gap-2">
        <Checkbox
          id="remember-device"
          :model-value="rememberDevice"
          :disabled="props.isLoading"
          @update:model-value="rememberDevice = $event as boolean"
        />
        <label
          for="remember-device"
          class="text-sm leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
        >
          {{ t('auth.twoFactor.rememberDevice') }}
        </label>
      </div>

      <Button
        type="submit"
        class="w-full"
        :disabled="!canSubmit || props.isLoading"
      >
        <Loader2
          v-if="props.isLoading"
          class="animate-spin"
        />
        {{ props.isLoading ? t('auth.twoFactor.submitting') : t('auth.twoFactor.submit') }}
      </Button>

      <div class="flex flex-col items-center gap-2">
        <button
          type="button"
          class="text-muted-foreground hover:text-primary text-sm underline underline-offset-4"
          @click="toggleBackup"
        >
          {{ useBackup ? t('auth.twoFactor.useAuthCode') : t('auth.twoFactor.useBackupCode') }}
        </button>
        <button
          type="button"
          class="text-muted-foreground hover:text-primary inline-flex items-center gap-1 text-sm underline underline-offset-4"
          @click="emit('back')"
        >
          <ArrowLeft class="h-3 w-3" />
          {{ t('auth.twoFactor.backToLogin') }}
        </button>
      </div>
    </FieldGroup>
  </form>
</template>
