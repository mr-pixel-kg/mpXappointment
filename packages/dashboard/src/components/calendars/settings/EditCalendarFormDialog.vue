<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { Loader2 } from 'lucide-vue-next';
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
import type { CalendarFormResponseDto, UpdateCalendarFormDto } from '@/types';

const { t } = useI18n();

const props = defineProps<{
  open: boolean;
  calendarForm: CalendarFormResponseDto | null;
  isLoading?: boolean;
}>();

const emit = defineEmits<{
  'update:open': [value: boolean];
  submit: [calendarFormId: string, data: UpdateCalendarFormDto];
}>();

const slug = ref('');
const isActive = ref(true);
const confirmationRequired = ref(false);

watch(
  () => props.calendarForm,
  (calendarForm) => {
    if (calendarForm) {
      slug.value = calendarForm.slug;
      isActive.value = calendarForm.isActive;
      confirmationRequired.value = calendarForm.confirmationRequired;
    }
  },
  { immediate: true },
);

const hasChanges = computed(() => {
  if (!props.calendarForm) return false;
  return (
    slug.value !== props.calendarForm.slug ||
    isActive.value !== props.calendarForm.isActive ||
    confirmationRequired.value !== props.calendarForm.confirmationRequired
  );
});

function close() {
  emit('update:open', false);
}

function handleSubmit() {
  if (!props.calendarForm) return;

  const data: UpdateCalendarFormDto = {};

  if (slug.value !== props.calendarForm.slug) {
    data.slug = slug.value;
  }
  if (isActive.value !== props.calendarForm.isActive) {
    data.isActive = isActive.value;
  }
  if (confirmationRequired.value !== props.calendarForm.confirmationRequired) {
    data.confirmationRequired = confirmationRequired.value;
  }

  emit('submit', props.calendarForm.id, data);
}

const canSubmit = computed(() => {
  return props.calendarForm && hasChanges.value && !props.isLoading && slug.value.trim().length > 0;
});
</script>

<template>
  <Dialog
    :open="open"
    @update:open="close"
  >
    <DialogContent class="sm:max-w-md">
      <DialogHeader>
        <DialogTitle>{{ t('calendars.settings.editFormDialog.title') }}</DialogTitle>
        <DialogDescription>
          {{ t('calendars.settings.editFormDialog.description') }}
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
            <Label for="edit-booking-slug">{{
              t('calendars.settings.attachFormDialog.slugLabel')
            }}</Label>
            <Input
              id="edit-booking-slug"
              v-model="slug"
              type="text"
              :placeholder="t('calendars.settings.attachFormDialog.slugPlaceholder')"
              :disabled="props.isLoading"
            />
            <p class="text-muted-foreground text-sm">
              {{ t('calendars.settings.attachFormDialog.slugDescription') }}
            </p>
          </div>

          <div class="flex items-center justify-between rounded-lg border p-4">
            <div class="space-y-0.5">
              <Label>{{ t('calendars.settings.attachFormDialog.isActiveLabel') }}</Label>
              <p class="text-muted-foreground text-sm">
                {{ t('calendars.settings.attachFormDialog.isActiveDescription') }}
              </p>
            </div>
            <Switch
              v-model:model-value="isActive"
              :disabled="props.isLoading"
            />
          </div>

          <div class="flex items-center justify-between rounded-lg border p-4">
            <div class="space-y-0.5">
              <Label>{{ t('calendars.settings.attachFormDialog.confirmationLabel') }}</Label>
              <p class="text-muted-foreground text-sm">
                {{ t('calendars.settings.attachFormDialog.confirmationDescription') }}
              </p>
            </div>
            <Switch
              v-model:model-value="confirmationRequired"
              :disabled="props.isLoading"
            />
          </div>
        </div>
      </div>

      <DialogFooter>
        <Button
          type="button"
          variant="outline"
          :disabled="props.isLoading"
          @click="close"
        >
          {{ t('common.actions.cancel') }}
        </Button>
        <Button
          :disabled="!canSubmit"
          @click="handleSubmit"
        >
          <Loader2
            v-if="props.isLoading"
            class="mr-2 h-4 w-4 animate-spin"
          />
          {{
            props.isLoading
              ? t('common.status.saving')
              : t('calendars.settings.editFormDialog.save')
          }}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
