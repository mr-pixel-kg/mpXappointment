<script setup lang="ts">
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { Button } from '@/components/ui/button';
import { ConfirmActionDialog, DangerZoneCard, DangerZoneRow } from '@/components/danger-zone';

const { t } = useI18n();

defineProps<{
  formName: string;
  isOwner?: boolean;
  canLeave?: boolean;
  isLoading?: boolean;
}>();

const emit = defineEmits<{
  delete: [];
  leave: [];
}>();

const deleteDialogOpen = ref(false);
const leaveDialogOpen = ref(false);
</script>

<template>
  <DangerZoneCard v-if="isOwner || canLeave">
    <DangerZoneRow
      v-if="isOwner"
      :title="t('forms.settings.dangerZone.deleteForm')"
      :description="t('forms.settings.dangerZone.deleteDescription')"
    >
      <Button
        variant="destructive"
        @click="deleteDialogOpen = true"
      >
        {{ t('forms.settings.dangerZone.deleteForm') }}
      </Button>
    </DangerZoneRow>
    <DangerZoneRow
      v-if="canLeave"
      :title="t('forms.settings.dangerZone.leaveForm')"
      :description="t('forms.settings.dangerZone.leaveDescription')"
    >
      <Button
        variant="outline"
        class="text-destructive hover:text-destructive"
        @click="leaveDialogOpen = true"
      >
        {{ t('forms.settings.dangerZone.leaveForm') }}
      </Button>
    </DangerZoneRow>
  </DangerZoneCard>

  <ConfirmActionDialog
    v-model:open="deleteDialogOpen"
    :title="t('forms.settings.dangerZone.confirmDeleteTitle', { name: formName })"
    :description="t('common.cannotBeUndone')"
    :action-label="t('forms.settings.dangerZone.deleteForm')"
    :loading-label="t('common.status.deleting')"
    :confirm-text="formName"
    :is-loading="isLoading"
    @confirm="emit('delete')"
  />

  <ConfirmActionDialog
    v-model:open="leaveDialogOpen"
    :title="t('forms.settings.dangerZone.confirmLeaveTitle', { name: formName })"
    :description="t('forms.settings.dangerZone.confirmLeaveDescription')"
    :action-label="t('forms.settings.dangerZone.leaveForm')"
    :loading-label="t('common.status.leaving')"
    :is-loading="isLoading"
    @confirm="emit('leave')"
  />
</template>
