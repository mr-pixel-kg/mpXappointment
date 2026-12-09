<script setup lang="ts">
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { Button } from '@/components/ui/button';
import { ConfirmActionDialog, DangerZoneCard, DangerZoneRow } from '@/components/danger-zone';

const { t } = useI18n();

defineProps<{
  organizationName: string;
  isLoading?: boolean;
}>();

const emit = defineEmits<{
  submit: [];
}>();

const dialogOpen = ref(false);
</script>

<template>
  <DangerZoneCard>
    <DangerZoneRow
      :title="t('organizations.settings.dangerZone.delete')"
      :description="t('organizations.settings.dangerZone.deleteDescription')"
    >
      <Button
        variant="destructive"
        @click="dialogOpen = true"
      >
        {{ t('organizations.settings.dangerZone.delete') }}
      </Button>
    </DangerZoneRow>
  </DangerZoneCard>

  <ConfirmActionDialog
    v-model:open="dialogOpen"
    :title="t('organizations.settings.dangerZone.confirmTitle', { name: organizationName })"
    :description="t('organizations.settings.dangerZone.confirmDescription')"
    :action-label="t('organizations.settings.dangerZone.delete')"
    :loading-label="t('common.status.deleting')"
    :confirm-text="organizationName"
    :is-loading="isLoading"
    @confirm="emit('submit')"
  />
</template>
