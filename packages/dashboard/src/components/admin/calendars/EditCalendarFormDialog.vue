<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { toast } from 'vue-sonner';
import { Loader2 } from 'lucide-vue-next';
import type { CalendarFormResponseDto, UpdateCalendarFormDto } from '@/types';
import { calendarFormsApi } from '@/api/calendar-forms.api';
import { getApiErrorMessage } from '@/utils/error';

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';

const props = defineProps<{
  open: boolean;
  organizationId: string;
  calendarId: string;
  calendarForm: CalendarFormResponseDto | null;
}>();

const emit = defineEmits<{
  'update:open': [value: boolean];
  updated: [];
}>();

const { t } = useI18n();

const isUpdating = ref(false);
const slug = ref('');
const isActive = ref(true);
const confirmationRequired = ref(false);

watch(
  () => props.open,
  (open) => {
    if (open && props.calendarForm) {
      slug.value = props.calendarForm.slug;
      isActive.value = props.calendarForm.isActive;
      confirmationRequired.value = props.calendarForm.confirmationRequired;
    }
  },
);

const hasChanges = computed(() => {
  if (!props.calendarForm) return false;
  return (
    slug.value !== props.calendarForm.slug ||
    isActive.value !== props.calendarForm.isActive ||
    confirmationRequired.value !== props.calendarForm.confirmationRequired
  );
});

async function handleSubmit() {
  if (!props.calendarForm) return;

  isUpdating.value = true;
  try {
    const payload: UpdateCalendarFormDto = {};
    if (slug.value !== props.calendarForm.slug) payload.slug = slug.value;
    if (isActive.value !== props.calendarForm.isActive) payload.isActive = isActive.value;
    if (confirmationRequired.value !== props.calendarForm.confirmationRequired)
      payload.confirmationRequired = confirmationRequired.value;

    if (Object.keys(payload).length === 0) {
      emit('update:open', false);
      return;
    }

    await calendarFormsApi.update(
      props.organizationId,
      props.calendarId,
      props.calendarForm.id,
      payload,
    );
    toast.success(t('admin.calendars.forms.editSuccess'));
    emit('updated');
    emit('update:open', false);
  } catch (error) {
    toast.error(getApiErrorMessage(error, t('admin.calendars.forms.editError')));
  } finally {
    isUpdating.value = false;
  }
}

function close() {
  emit('update:open', false);
}

const canSubmit = computed(() => {
  return (
    props.calendarForm && hasChanges.value && !isUpdating.value && slug.value.trim().length > 0
  );
});
</script>

<template>
  <Dialog
    :open="props.open"
    @update:open="close"
  >
    <DialogContent class="sm:max-w-md">
      <DialogHeader>
        <DialogTitle>{{ t('admin.calendars.forms.editTitle') }}</DialogTitle>
        <DialogDescription>
          {{ t('admin.calendars.forms.editDescription', { name: calendarForm?.form.name || '' }) }}
        </DialogDescription>
      </DialogHeader>

      <div
        v-if="props.calendarForm"
        class="space-y-4 py-4"
      >
        <div class="bg-muted/50 rounded-lg border p-3">
          <p class="truncate font-medium">
            {{ props.calendarForm.form.name }}
          </p>
          <p
            v-if="props.calendarForm.form.description"
            class="text-muted-foreground truncate text-sm"
          >
            {{ props.calendarForm.form.description }}
          </p>
        </div>

        <div class="space-y-4">
          <div class="space-y-2">
            <Label for="edit-booking-slug">{{ t('admin.calendars.forms.slugLabel') }}</Label>
            <Input
              id="edit-booking-slug"
              v-model="slug"
              type="text"
              :placeholder="t('admin.calendars.forms.slugPlaceholder')"
              :disabled="isUpdating"
            />
            <p class="text-muted-foreground text-sm">
              {{ t('admin.calendars.forms.slugHint') }}
            </p>
          </div>

          <div class="flex items-center justify-between rounded-lg border p-4">
            <div class="space-y-0.5">
              <Label>{{ t('admin.calendars.forms.isActiveLabel') }}</Label>
              <p class="text-muted-foreground text-sm">
                {{ t('admin.calendars.forms.isActiveHint') }}
              </p>
            </div>
            <Switch
              v-model:model-value="isActive"
              :disabled="isUpdating"
            />
          </div>

          <div class="flex items-center justify-between rounded-lg border p-4">
            <div class="space-y-0.5">
              <Label>{{ t('admin.calendars.forms.confirmationLabel') }}</Label>
              <p class="text-muted-foreground text-sm">
                {{ t('admin.calendars.forms.confirmationHint') }}
              </p>
            </div>
            <Switch
              v-model:model-value="confirmationRequired"
              :disabled="isUpdating"
            />
          </div>
        </div>
      </div>

      <DialogFooter>
        <Button
          type="button"
          variant="outline"
          :disabled="isUpdating"
          @click="close"
        >
          {{ t('common.actions.cancel') }}
        </Button>
        <Button
          :disabled="!canSubmit"
          @click="handleSubmit"
        >
          <Loader2
            v-if="isUpdating"
            class="mr-2 h-4 w-4 animate-spin"
          />
          {{ isUpdating ? t('common.status.saving') : t('common.actions.saveChanges') }}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
