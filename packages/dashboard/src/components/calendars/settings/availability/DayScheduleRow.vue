<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { Plus, Trash2 } from 'lucide-vue-next';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import CopyTimesMenu from './CopyTimesMenu.vue';
import {
  isSlotValid,
  getOverlappingSlotIds,
  type DayKey,
  type DaySchedule,
} from '@/lib/availability/slots';

const { t } = useI18n();

const props = defineProps<{
  dayKey: DayKey;
  day: DaySchedule;
  label: string;
  dayLabels: Record<DayKey, string>;
  disabled?: boolean;
}>();

const emit = defineEmits<{
  toggle: [dayKey: DayKey, enabled: boolean];
  addSlot: [dayKey: DayKey];
  removeSlot: [dayKey: DayKey, slotId: string];
  updateSlot: [dayKey: DayKey, slotId: string, field: 'start' | 'end', value: string];
  copy: [sourceDay: DayKey, targets: DayKey[]];
}>();

const overlappingIds = computed(() =>
  props.day.enabled ? getOverlappingSlotIds(props.day.slots) : new Set<string>(),
);

function slotInvalid(slotId: string, slot: { start: string; end: string; id: string }): boolean {
  if (!props.day.enabled) return false;
  return !isSlotValid(slot) || overlappingIds.value.has(slotId);
}

const dayError = computed(() => {
  if (!props.day.enabled) return '';
  if (props.day.slots.length === 0) return t('calendars.settings.availability.slotRequired');
  if (props.day.slots.some((slot) => !isSlotValid(slot))) {
    return t('calendars.settings.availability.invalidTime');
  }
  if (overlappingIds.value.size > 0) return t('calendars.settings.availability.overlapError');
  return '';
});
</script>

<template>
  <div
    class="rounded-lg border p-4 transition-colors"
    :class="{ 'bg-muted/30': !day.enabled }"
  >
    <div class="flex items-center justify-between gap-3">
      <div class="flex items-center gap-3">
        <Switch
          :id="`day-${dayKey}`"
          :model-value="day.enabled"
          :disabled="disabled"
          @update:model-value="(value: boolean) => emit('toggle', dayKey, value)"
        />
        <Label
          :for="`day-${dayKey}`"
          class="font-medium"
          :class="{
            'text-muted-foreground': !day.enabled,
            'cursor-pointer': !disabled,
            'cursor-not-allowed': disabled,
          }"
        >
          {{ label }}
        </Label>
      </div>

      <div
        v-if="day.enabled"
        class="flex items-center gap-1"
      >
        <CopyTimesMenu
          :source-day="dayKey"
          :day-labels="dayLabels"
          :disabled="disabled || day.slots.length === 0"
          @copy="(targets) => emit('copy', dayKey, targets)"
        />
        <Button
          variant="outline"
          size="sm"
          :disabled="disabled"
          @click="emit('addSlot', dayKey)"
        >
          <Plus class="mr-1 h-4 w-4" />
          {{ t('calendars.settings.availability.addSlot') }}
        </Button>
      </div>
      <span
        v-else
        class="text-muted-foreground text-sm"
      >
        {{ t('calendars.settings.availability.dayDisabled') }}
      </span>
    </div>

    <div
      v-if="day.enabled && day.slots.length > 0"
      class="mt-4 space-y-3"
    >
      <div
        v-for="slot in day.slots"
        :key="slot.id"
        class="flex items-center gap-3"
      >
        <div class="flex flex-1 items-center gap-2">
          <Label
            :for="`slot-${slot.id}-start`"
            class="sr-only"
          >
            {{ t('calendars.settings.availability.slotStartLabel', { day: label }) }}
          </Label>
          <Input
            :id="`slot-${slot.id}-start`"
            type="time"
            :model-value="slot.start"
            :disabled="disabled"
            class="w-32"
            :aria-invalid="slotInvalid(slot.id, slot)"
            :aria-describedby="dayError ? `day-error-${dayKey}` : undefined"
            :class="{ 'border-destructive': slotInvalid(slot.id, slot) }"
            @update:model-value="(value) => emit('updateSlot', dayKey, slot.id, 'start', String(value))"
          />

          <span class="text-muted-foreground">
            {{ t('calendars.settings.availability.to') }}
          </span>

          <Label
            :for="`slot-${slot.id}-end`"
            class="sr-only"
          >
            {{ t('calendars.settings.availability.slotEndLabel', { day: label }) }}
          </Label>
          <Input
            :id="`slot-${slot.id}-end`"
            type="time"
            :model-value="slot.end"
            :disabled="disabled"
            class="w-32"
            :aria-invalid="slotInvalid(slot.id, slot)"
            :aria-describedby="dayError ? `day-error-${dayKey}` : undefined"
            :class="{ 'border-destructive': slotInvalid(slot.id, slot) }"
            @update:model-value="(value) => emit('updateSlot', dayKey, slot.id, 'end', String(value))"
          />
        </div>

        <Button
          variant="ghost"
          size="icon"
          :disabled="disabled"
          class="text-muted-foreground hover:text-destructive h-8 w-8"
          :title="t('calendars.settings.availability.removeSlot')"
          @click="emit('removeSlot', dayKey, slot.id)"
        >
          <Trash2 class="h-4 w-4" />
          <span class="sr-only">{{ t('calendars.settings.availability.removeSlot') }}</span>
        </Button>
      </div>

      <p
        v-if="dayError"
        :id="`day-error-${dayKey}`"
        class="text-destructive text-sm"
      >
        {{ dayError }}
      </p>
    </div>
  </div>
</template>
