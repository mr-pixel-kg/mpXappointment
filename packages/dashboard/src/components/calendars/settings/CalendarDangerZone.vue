<script setup lang="ts">
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { Button } from '@/components/ui/button';
import { ConfirmActionDialog, DangerZoneCard, DangerZoneRow } from '@/components/danger-zone';

const { t } = useI18n();

defineProps<{
  calendarName: string;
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
      :title="t('calendars.settings.dangerZone.deleteCalendar')"
      :description="t('calendars.settings.dangerZone.deleteDescription')"
    >
      <Button
        variant="destructive"
        @click="deleteDialogOpen = true"
      >
        {{ t('calendars.settings.dangerZone.deleteCalendar') }}
      </Button>
    </DangerZoneRow>
    <DangerZoneRow
      v-if="canLeave"
      :title="t('calendars.settings.dangerZone.leaveCalendar')"
      :description="t('calendars.settings.dangerZone.leaveDescription')"
    >
      <Button
        variant="outline"
        class="text-destructive hover:text-destructive"
        @click="leaveDialogOpen = true"
      >
        {{ t('calendars.settings.dangerZone.leaveCalendar') }}
      </Button>
    </DangerZoneRow>
  </DangerZoneCard>

  <ConfirmActionDialog
    v-model:open="deleteDialogOpen"
    :title="t('calendars.settings.dangerZone.confirmDeleteTitle', { name: calendarName })"
    :description="t('common.cannotBeUndone')"
    :action-label="t('calendars.settings.dangerZone.deleteCalendar')"
    :loading-label="t('common.status.deleting')"
    :confirm-text="calendarName"
    :is-loading="isLoading"
    @confirm="emit('delete')"
  />

  <ConfirmActionDialog
    v-model:open="leaveDialogOpen"
    :title="t('calendars.settings.dangerZone.confirmLeaveTitle', { name: calendarName })"
    :description="t('calendars.settings.dangerZone.confirmLeaveDescription')"
    :action-label="t('calendars.settings.dangerZone.leaveCalendar')"
    :loading-label="t('common.status.leaving')"
    :is-loading="isLoading"
    @confirm="emit('leave')"
  />
</template>
