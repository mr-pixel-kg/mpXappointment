<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue';
import { useI18n } from 'vue-i18n';
import { Plus, Trash2, Loader2 } from 'lucide-vue-next';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import {
  useCalendarAvailability,
  type DayKey,
  type DaySchedule,
  type TimeSlot,
} from '@/composables/useCalendarAvailability';

const { t } = useI18n();

const props = defineProps<{
  disabled?: boolean;
}>();

const isFormDisabled = computed(() => props.disabled);

const { weeklySchedule, isLoading, isSaving, fetchSchedules, saveSchedules, hasScheduleChanges } =
  useCalendarAvailability();

const days: DayKey[] = [
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
  'sunday',
];

const schedule = ref<Record<DayKey, DaySchedule>>(createEmptySchedule());

const dayLabels = computed(() => ({
  monday: t('calendars.settings.availability.monday'),
  tuesday: t('calendars.settings.availability.tuesday'),
  wednesday: t('calendars.settings.availability.wednesday'),
  thursday: t('calendars.settings.availability.thursday'),
  friday: t('calendars.settings.availability.friday'),
  saturday: t('calendars.settings.availability.saturday'),
  sunday: t('calendars.settings.availability.sunday'),
}));

const hasChanges = computed(() => hasScheduleChanges(schedule.value));

const canSave = computed(() => hasChanges.value && !hasValidationErrors() && !isSaving.value);

function createEmptySchedule(): Record<DayKey, DaySchedule> {
  return {
    monday: { enabled: false, slots: [] },
    tuesday: { enabled: false, slots: [] },
    wednesday: { enabled: false, slots: [] },
    thursday: { enabled: false, slots: [] },
    friday: { enabled: false, slots: [] },
    saturday: { enabled: false, slots: [] },
    sunday: { enabled: false, slots: [] },
  };
}

function deepCloneSchedule(src: Record<DayKey, DaySchedule>): Record<DayKey, DaySchedule> {
  const result = createEmptySchedule();
  for (const day of days) {
    result[day] = {
      enabled: src[day].enabled,
      slots: src[day].slots.map((slot) => ({ ...slot })),
    };
  }
  return result;
}

function generateId(): string {
  return Math.random().toString(36).substring(2, 9);
}

function createDefaultSlot(afterTime?: string): TimeSlot {
  const start = afterTime ?? '09:00';
  return {
    id: generateId(),
    start,
    end: addHour(start),
  };
}

function addHour(time: string): string {
  const parts = time.split(':').map(Number);
  const hours = parts[0] ?? 0;
  const minutes = parts[1] ?? 0;
  const newHours = Math.min(hours + 1, 23);
  return `${newHours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
}

function isSlotValid(slot: TimeSlot): boolean {
  return Boolean(slot.start && slot.end && slot.start < slot.end);
}

function hasValidationErrors(): boolean {
  for (const day of days) {
    const daySchedule = schedule.value[day];
    if (daySchedule.enabled) {
      for (const slot of daySchedule.slots) {
        if (!isSlotValid(slot)) return true;
      }
    }
  }
  return false;
}

function onDayToggle(day: DayKey, enabled: boolean) {
  if (enabled && schedule.value[day].slots.length === 0) {
    schedule.value[day].slots.push(createDefaultSlot());
  }
}

function addSlot(day: DayKey) {
  const slots = schedule.value[day].slots;
  const lastSlot = slots[slots.length - 1];
  schedule.value[day].slots.push(createDefaultSlot(lastSlot?.end));
}

function removeSlot(day: DayKey, slotId: string) {
  const daySchedule = schedule.value[day];
  daySchedule.slots = daySchedule.slots.filter((s) => s.id !== slotId);
}

function updateSlotTime(day: DayKey, slotId: string, field: 'start' | 'end', value: string) {
  const slot = schedule.value[day].slots.find((s) => s.id === slotId);
  if (slot) {
    slot[field] = value;
  }
}

async function handleSave() {
  if (!canSave.value) return;
  await saveSchedules(schedule.value);
}

watch(
  weeklySchedule,
  (newSchedule) => {
    schedule.value = deepCloneSchedule(newSchedule);
  },
  { immediate: true },
);

onMounted(() => {
  fetchSchedules();
});
</script>

<template>
  <div class="space-y-6">
    <div
      v-if="isLoading"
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
        <div
          v-for="day in days"
          :key="day"
          class="rounded-lg border p-4"
          :class="{ 'bg-muted/30': !schedule[day].enabled }"
        >
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-3">
              <Switch
                :id="`day-${day}`"
                v-model:model-value="schedule[day].enabled"
                :disabled="isFormDisabled"
                @update:model-value="onDayToggle(day, $event)"
              />
              <Label
                :for="`day-${day}`"
                class="font-medium"
                :class="{
                  'text-muted-foreground': !schedule[day].enabled,
                  'cursor-pointer': !isFormDisabled,
                  'cursor-not-allowed': isFormDisabled,
                }"
              >
                {{ dayLabels[day] }}
              </Label>
            </div>

            <Button
              v-if="schedule[day].enabled"
              variant="outline"
              size="sm"
              :disabled="isFormDisabled"
              @click="addSlot(day)"
            >
              <Plus class="mr-1 h-4 w-4" />
              {{ t('calendars.settings.availability.addSlot') }}
            </Button>
          </div>

          <div
            v-if="schedule[day].slots.length > 0"
            class="mt-4 space-y-3"
          >
            <div
              v-for="slot in schedule[day].slots"
              :key="slot.id"
              class="flex items-center gap-3"
            >
              <div class="flex flex-1 items-center gap-2">
                <Input
                  type="time"
                  :model-value="slot.start"
                  :disabled="!schedule[day].enabled || isFormDisabled"
                  class="w-32"
                  :class="{ 'border-destructive': schedule[day].enabled && !isSlotValid(slot) }"
                  @update:model-value="updateSlotTime(day, slot.id, 'start', String($event))"
                />

                <span class="text-muted-foreground">
                  {{ t('calendars.settings.availability.to') }}
                </span>

                <Input
                  type="time"
                  :model-value="slot.end"
                  :disabled="!schedule[day].enabled || isFormDisabled"
                  class="w-32"
                  :class="{ 'border-destructive': schedule[day].enabled && !isSlotValid(slot) }"
                  @update:model-value="updateSlotTime(day, slot.id, 'end', String($event))"
                />

                <span
                  v-if="schedule[day].enabled && !isSlotValid(slot)"
                  class="text-destructive text-sm"
                >
                  {{ t('calendars.settings.availability.invalidTime') }}
                </span>
              </div>

              <Button
                variant="ghost"
                size="icon"
                :disabled="!schedule[day].enabled || isFormDisabled"
                class="text-muted-foreground hover:text-destructive h-8 w-8"
                :title="t('calendars.settings.availability.removeSlot')"
                @click="removeSlot(day, slot.id)"
              >
                <Trash2 class="h-4 w-4" />
                <span class="sr-only">{{ t('calendars.settings.availability.removeSlot') }}</span>
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div class="flex items-center justify-between border-t pt-4">
        <p
          v-if="hasChanges && !isFormDisabled"
          class="text-muted-foreground text-sm"
        >
          {{ t('calendars.settings.availability.unsavedChanges') }}
        </p>
        <div v-else />

        <TooltipProvider v-if="isFormDisabled">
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
            v-if="isSaving"
            class="mr-2 h-4 w-4 animate-spin"
          />
          {{ isSaving ? t('common.status.saving') : t('common.actions.saveChanges') }}
        </Button>
      </div>
    </template>
  </div>
</template>
