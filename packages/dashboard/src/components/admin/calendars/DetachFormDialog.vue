<script setup lang="ts">
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { toast } from 'vue-sonner';
import type { CalendarFormResponseDto } from '@/types';
import { calendarFormsApi } from '@/api/calendar-forms.api';
import { getApiErrorMessage } from '@/utils/error';

import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';

const props = defineProps<{
  open: boolean;
  organizationId: string;
  calendarId: string;
  calendarForm: CalendarFormResponseDto | null;
}>();

const emit = defineEmits<{
  'update:open': [value: boolean];
  detached: [];
}>();

const { t } = useI18n();
const isDetaching = ref(false);

async function handleDetach() {
  if (!props.calendarForm) return;

  isDetaching.value = true;
  try {
    await calendarFormsApi.detach(props.organizationId, props.calendarId, props.calendarForm.id);
    toast.success(t('admin.calendars.forms.detachSuccess'));
    emit('detached');
    emit('update:open', false);
  } catch (error) {
    toast.error(getApiErrorMessage(error, t('admin.calendars.forms.detachError')));
  } finally {
    isDetaching.value = false;
  }
}

function handleCancel() {
  emit('update:open', false);
}
</script>

<template>
  <AlertDialog
    :open="props.open"
    @update:open="emit('update:open', $event)"
  >
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogTitle>{{ t('admin.calendars.forms.detachTitle') }}</AlertDialogTitle>
        <AlertDialogDescription>
          {{
            t('admin.calendars.forms.detachDescription', {
              name: calendarForm?.form.name || '',
            })
          }}
        </AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter>
        <Button
          variant="outline"
          :disabled="isDetaching"
          @click="handleCancel"
        >
          {{ t('common.actions.cancel') }}
        </Button>
        <Button
          variant="destructive"
          :disabled="isDetaching"
          @click="handleDetach"
        >
          {{ t('admin.calendars.forms.detach') }}
        </Button>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
</template>
