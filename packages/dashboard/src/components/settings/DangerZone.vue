<script setup lang="ts">
import { ref, useId, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ConfirmActionDialog, DangerZoneCard, DangerZoneRow } from '@/components/danger-zone';

const { t } = useI18n();

defineProps<{
  isLoading?: boolean;
}>();

const emit = defineEmits<{
  submit: [password: string];
}>();

const dialogOpen = ref(false);
const password = ref('');
const passwordId = useId();

watch(dialogOpen, (isOpen) => {
  if (!isOpen) password.value = '';
});

function handleConfirm() {
  if (password.value.trim()) emit('submit', password.value);
}
</script>

<template>
  <DangerZoneCard>
    <DangerZoneRow
      :title="t('settings.danger.deleteAccount')"
      :description="t('settings.danger.deleteAccountDescription')"
    >
      <Button
        variant="destructive"
        @click="dialogOpen = true"
      >
        {{ t('settings.danger.deleteAccount') }}
      </Button>
    </DangerZoneRow>
  </DangerZoneCard>

  <ConfirmActionDialog
    v-model:open="dialogOpen"
    :title="t('settings.danger.confirmTitle')"
    :description="t('settings.danger.confirmDescription')"
    :action-label="t('settings.danger.deleteAccount')"
    :loading-label="t('common.status.deleting')"
    :confirm-disabled="!password.trim()"
    :is-loading="isLoading"
    @confirm="handleConfirm"
  >
    <div class="space-y-2">
      <Label :for="passwordId">
        {{ t('settings.danger.passwordLabel') }}
      </Label>
      <Input
        :id="passwordId"
        v-model="password"
        type="password"
        autocomplete="current-password"
        :disabled="isLoading"
      />
    </div>
  </ConfirmActionDialog>
</template>
