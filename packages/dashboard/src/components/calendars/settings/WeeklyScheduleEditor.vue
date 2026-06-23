<script setup lang="ts">
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue';
import { onBeforeRouteLeave } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { Loader2 } from 'lucide-vue-next';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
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
import { toast } from 'vue-sonner';
import DayScheduleRow from './availability/DayScheduleRow.vue';
import { useCalendarAvailabilityStore } from '@/stores/calendar-availability.store';
import {
  cloneSchedule,
  createEmptySchedule,
  createDefaultSlot,
  hasScheduleErrors,
  DAY_KEYS,
  type DayKey,
  type DaySchedule,
} from '@/lib/availability/slots';

const { t } = useI18n();

const props = defineProps<{
  disabled?: boolean;
}>();

const store = useCalendarAvailabilityStore();

const schedule = ref<Record<DayKey, DaySchedule>>(createEmptySchedule());

const dayLabels = computed<Record<DayKey, string>>(() => ({
  monday: t('calendars.settings.availability.monday'),
  tuesday: t('calendars.settings.availability.tuesday'),
  wednesday: t('calendars.settings.availability.wednesday'),
  thursday: t('calendars.settings.availability.thursday'),
  friday: t('calendars.settings.availability.friday'),
  saturday: t('calendars.settings.availability.saturday'),
  sunday: t('calendars.settings.availability.sunday'),
}));

const hasChanges = computed(() => store.hasScheduleChanges(schedule.value));
const hasErrors = computed(() => hasScheduleErrors(schedule.value));
const canSave = computed(() => hasChanges.value && !hasErrors.value && !store.isSaving);

function onToggle(day: DayKey, enabled: boolean) {
  schedule.value[day].enabled = enabled;
  if (enabled && schedule.value[day].slots.length === 0) {
    schedule.value[day].slots.push(createDefaultSlot());
  }
}

function onAddSlot(day: DayKey) {
  const slots = schedule.value[day].slots;
  const lastSlot = slots[slots.length - 1];
  slots.push(createDefaultSlot(lastSlot?.end));
}

function onRemoveSlot(day: DayKey, slotId: string) {
  const daySchedule = schedule.value[day];
  daySchedule.slots = daySchedule.slots.filter((s) => s.id !== slotId);
}

function onUpdateSlot(day: DayKey, slotId: string, field: 'start' | 'end', value: string) {
  const slot = schedule.value[day].slots.find((s) => s.id === slotId);
  if (slot) {
    slot[field] = value;
  }
}

function onCopy(sourceDay: DayKey, targets: DayKey[]) {
  const source = schedule.value[sourceDay];
  for (const target of targets) {
    schedule.value[target] = {
      enabled: true,
      slots: source.slots.map((slot) => ({ ...slot, id: createDefaultSlot().id })),
    };
  }
  toast.success(t('calendars.settings.availability.copiedTimes'));
}

function discard() {
  schedule.value = cloneSchedule(store.weeklySchedule);
}

async function handleSave() {
  if (!canSave.value) return;
  await store.saveSchedules(schedule.value);
}

watch(
  () => store.weeklySchedule,
  (newSchedule) => {
    schedule.value = cloneSchedule(newSchedule);
  },
  { immediate: true, deep: true },
);

const showLeaveDialog = ref(false);
let resolveLeave: ((value: boolean) => void) | null = null;

function confirmLeave(confirmed: boolean) {
  showLeaveDialog.value = false;
  if (resolveLeave) {
    resolveLeave(confirmed);
    resolveLeave = null;
  }
}

onBeforeRouteLeave(async () => {
  if (!hasChanges.value || props.disabled) return true;
  showLeaveDialog.value = true;
  return new Promise<boolean>((resolve) => {
    resolveLeave = resolve;
  });
});

function handleBeforeUnload(event: BeforeUnloadEvent) {
  if (hasChanges.value && !props.disabled) {
    event.preventDefault();
    event.returnValue = '';
  }
}

onMounted(() => {
  window.addEventListener('beforeunload', handleBeforeUnload);
});

onBeforeUnmount(() => {
  window.removeEventListener('beforeunload', handleBeforeUnload);
});
</script>

<template>
  <div class="space-y-6">
    <div
      v-if="store.isLoading"
      class="space-y-4"
    >
      <div
        v-for="i in 7"
        :key="i"
        class="rounded-lg border p-4"
      >
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-3">
            <Skeleton class="h-5 w-9 rounded-full" />
            <Skeleton class="h-5 w-24" />
          </div>
          <Skeleton class="h-8 w-24 rounded-md" />
        </div>
        <div
          v-if="i <= 5"
          class="mt-4 space-y-3"
        >
          <div class="flex items-center gap-3">
            <Skeleton class="h-9 w-32" />
            <Skeleton class="h-4 w-6" />
            <Skeleton class="h-9 w-32" />
          </div>
        </div>
      </div>
    </div>

    <template v-else>
      <div class="space-y-4">
        <DayScheduleRow
          v-for="day in DAY_KEYS"
          :key="day"
          :day-key="day"
          :day="schedule[day]"
          :label="dayLabels[day]"
          :day-labels="dayLabels"
          :disabled="disabled"
          @toggle="onToggle"
          @add-slot="onAddSlot"
          @remove-slot="onRemoveSlot"
          @update-slot="onUpdateSlot"
          @copy="onCopy"
        />
      </div>

      <div class="flex items-center justify-between gap-3 border-t pt-4">
        <p
          v-if="hasChanges && !disabled"
          class="text-muted-foreground text-sm"
        >
          {{ t('calendars.settings.availability.unsavedChanges') }}
        </p>
        <div v-else />

        <div class="flex items-center gap-2">
          <Button
            v-if="hasChanges && !disabled"
            variant="ghost"
            :disabled="store.isSaving"
            @click="discard"
          >
            {{ t('calendars.settings.availability.discardChanges') }}
          </Button>

          <TooltipProvider v-if="disabled">
            <Tooltip>
              <TooltipTrigger as-child>
                <span>
                  <Button disabled>
                    {{ t('common.actions.saveChanges') }}
                  </Button>
                </span>
              </TooltipTrigger>
              <TooltipContent>
                <p>{{ t('common.permissions.noEditPermission') }}</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
          <Button
            v-else
            :disabled="!canSave"
            @click="handleSave"
          >
            <Loader2
              v-if="store.isSaving"
              class="mr-2 h-4 w-4 animate-spin"
            />
            {{ store.isSaving ? t('common.status.saving') : t('common.actions.saveChanges') }}
          </Button>
        </div>
      </div>
    </template>

    <AlertDialog
      :open="showLeaveDialog"
      @update:open="(value) => !value && confirmLeave(false)"
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {{ t('calendars.settings.availability.discardConfirmTitle') }}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {{ t('calendars.settings.availability.discardConfirmDescription') }}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel @click="confirmLeave(false)">
            {{ t('common.actions.cancel') }}
          </AlertDialogCancel>
          <AlertDialogAction
            class="bg-destructive hover:bg-destructive/90 text-white"
            @click="confirmLeave(true)"
          >
            {{ t('calendars.settings.availability.discardChanges') }}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </div>
</template>
