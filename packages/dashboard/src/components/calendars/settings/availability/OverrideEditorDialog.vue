<script setup lang="ts">
import { ref, computed, watch, type Ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { z } from 'zod';
import type { DateValue } from '@internationalized/date';
import type { DateRange } from 'reka-ui';
import { Loader2 } from 'lucide-vue-next';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Calendar } from '@/components/ui/calendar';
import { RangeCalendar } from '@/components/ui/range-calendar';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { toCalendarDate, fromCalendarDate, todayCalendarDate } from '@/lib/availability/date-value';
import { parseLocalDateTime, toInclusiveLastDate } from '@/lib/availability/overrides';
import type { AvailabilityOverride } from '@/types';

type DateMode = 'single' | 'range' | 'multiple';

const { t } = useI18n();

const props = defineProps<{
  open: boolean;
  override?: AvailabilityOverride | null;
  isSubmitting?: boolean;
}>();

const emit = defineEmits<{
  'update:open': [value: boolean];
  submitSingle: [payload: SubmitSinglePayload];
  submitMultiple: [payload: SubmitMultiplePayload];
  submitUpdate: [id: string, payload: SubmitSinglePayload];
}>();

export interface SubmitSinglePayload {
  startDate: string;
  endDate: string;
  startTime: string;
  endTime: string;
  isAvailable: boolean;
  title?: string;
  allDay: boolean;
}

export interface SubmitMultiplePayload {
  dates: string[];
  startTime: string;
  endTime: string;
  isAvailable: boolean;
  title?: string;
  allDay: boolean;
}

const isEdit = computed(() => Boolean(props.override));

const title = ref('');
const isAvailable = ref(false);
const allDay = ref(false);
const startTime = ref('09:00');
const endTime = ref('17:00');
const dateMode = ref<DateMode>('single');

const singleDate = ref<DateValue>() as Ref<DateValue | undefined>;
const rangeDates = ref({ start: undefined, end: undefined }) as Ref<DateRange>;
const multipleDates = ref([]) as Ref<DateValue[]>;

const submitted = ref(false);

function resetForCreate() {
  title.value = '';
  isAvailable.value = false;
  allDay.value = false;
  startTime.value = '09:00';
  endTime.value = '17:00';
  dateMode.value = 'single';
  singleDate.value = todayCalendarDate();
  rangeDates.value = { start: undefined, end: undefined };
  multipleDates.value = [];
  submitted.value = false;
}

function resetForEdit(override: AvailabilityOverride) {
  title.value = override.title ?? '';
  isAvailable.value = override.isAvailable;
  multipleDates.value = [];
  submitted.value = false;

  if (override.startDate && override.endDate) {
    const firstDate = override.startDate;
    const lastDate = toInclusiveLastDate(override.endDate);

    allDay.value = true;
    startTime.value = '09:00';
    endTime.value = '17:00';
    dateMode.value = firstDate === lastDate ? 'single' : 'range';
    singleDate.value = toCalendarDate(firstDate);
    rangeDates.value = {
      start: toCalendarDate(firstDate),
      end: toCalendarDate(lastDate),
    };
    return;
  }

  const start = parseLocalDateTime(override.startAt ?? '');
  const end = parseLocalDateTime(override.endAt ?? '');

  allDay.value = false;
  startTime.value = start.time;
  endTime.value = end.time;
  dateMode.value = start.date === end.date ? 'single' : 'range';
  singleDate.value = toCalendarDate(start.date);
  rangeDates.value = {
    start: toCalendarDate(start.date),
    end: toCalendarDate(end.date),
  };
}

watch(
  () => props.open,
  (open) => {
    if (!open) return;
    if (props.override) {
      resetForEdit(props.override);
    } else {
      resetForCreate();
    }
  },
);

const selectedDates = computed<string[]>(() => {
  if (dateMode.value === 'single') {
    return singleDate.value ? [fromCalendarDate(singleDate.value)] : [];
  }
  if (dateMode.value === 'multiple') {
    return multipleDates.value.map(fromCalendarDate);
  }
  const { start, end } = rangeDates.value;
  if (!start || !end) return start ? [fromCalendarDate(start)] : [];
  return [fromCalendarDate(start), fromCalendarDate(end)];
});

const schema = computed(() =>
  z
    .object({
      title: z.string().max(100, t('calendars.settings.availability.overrides.titleTooLong')),
      allDay: z.boolean(),
      startTime: z.string(),
      endTime: z.string(),
      dateCount: z.number(),
    })
    .refine((d) => d.dateCount >= 1, {
      path: ['dates'],
      message: t('calendars.settings.availability.overrides.dateRequired'),
    })
    .refine((d) => d.allDay || d.startTime < d.endTime, {
      path: ['endTime'],
      message: t('calendars.settings.availability.invalidTime'),
    }),
);

const validation = computed(() =>
  schema.value.safeParse({
    title: title.value,
    allDay: allDay.value,
    startTime: startTime.value,
    endTime: endTime.value,
    dateCount: selectedDates.value.length,
  }),
);

function errorFor(field: string): string {
  if (!submitted.value || validation.value.success) return '';
  const issue = validation.value.error.issues.find((i) => i.path[0] === field);
  return issue?.message ?? '';
}

const showPerDayHint = computed(
  () => !isEdit.value && dateMode.value === 'multiple' && selectedDates.value.length > 1,
);

function handleSubmit() {
  submitted.value = true;
  if (!validation.value.success) return;

  const trimmedTitle = title.value.trim() || undefined;
  const dates = selectedDates.value;

  if (isEdit.value && props.override) {
    emit('submitUpdate', props.override.id, {
      startDate: dates[0] ?? '',
      endDate: dateMode.value === 'range' ? (dates[1] ?? dates[0] ?? '') : (dates[0] ?? ''),
      startTime: startTime.value,
      endTime: endTime.value,
      isAvailable: isAvailable.value,
      title: trimmedTitle,
      allDay: allDay.value,
    });
    return;
  }

  if (dateMode.value === 'multiple' && dates.length > 1) {
    emit('submitMultiple', {
      dates,
      startTime: startTime.value,
      endTime: endTime.value,
      isAvailable: isAvailable.value,
      title: trimmedTitle,
      allDay: allDay.value,
    });
    return;
  }

  emit('submitSingle', {
    startDate: dates[0] ?? '',
    endDate: dateMode.value === 'range' ? (dates[1] ?? dates[0] ?? '') : (dates[0] ?? ''),
    startTime: startTime.value,
    endTime: endTime.value,
    isAvailable: isAvailable.value,
    title: trimmedTitle,
    allDay: allDay.value,
  });
}

const dateModes: { value: DateMode; labelKey: string }[] = [
  { value: 'single', labelKey: 'calendars.settings.availability.overrides.dateModeSingle' },
  { value: 'range', labelKey: 'calendars.settings.availability.overrides.dateModeRange' },
  { value: 'multiple', labelKey: 'calendars.settings.availability.overrides.dateModeMultiple' },
];
</script>

<template>
  <Dialog
    :open="open"
    @update:open="(value) => emit('update:open', value)"
  >
    <DialogContent class="max-h-[90vh] overflow-y-auto sm:max-w-lg">
      <DialogHeader>
        <DialogTitle>
          {{
            isEdit
              ? t('calendars.settings.availability.overrides.editTitle')
              : t('calendars.settings.availability.overrides.createTitle')
          }}
        </DialogTitle>
        <DialogDescription>
          {{
            isEdit
              ? t('calendars.settings.availability.overrides.editDescription')
              : t('calendars.settings.availability.overrides.createDescription')
          }}
        </DialogDescription>
      </DialogHeader>

      <div class="space-y-5 py-2">
        <div class="space-y-2">
          <Label for="override-title">
            {{ t('calendars.settings.availability.overrides.labelTitle') }}
          </Label>
          <Input
            id="override-title"
            v-model="title"
            :placeholder="t('calendars.settings.availability.overrides.titlePlaceholder')"
            :aria-invalid="!!errorFor('title')"
            :aria-describedby="errorFor('title') ? 'override-title-error' : undefined"
          />
          <p
            v-if="errorFor('title')"
            id="override-title-error"
            class="text-destructive text-sm"
          >
            {{ errorFor('title') }}
          </p>
        </div>

        <div class="space-y-2">
          <Label>{{ t('calendars.settings.availability.overrides.typeLabel') }}</Label>
          <RadioGroup
            :model-value="isAvailable ? 'available' : 'blocked'"
            class="grid grid-cols-1 gap-2 sm:grid-cols-2"
            @update:model-value="(value) => (isAvailable = value === 'available')"
          >
            <Label
              class="hover:bg-accent flex cursor-pointer items-center gap-2 rounded-md border p-3"
              :class="{ 'border-destructive/50 bg-destructive/5': !isAvailable }"
            >
              <RadioGroupItem value="blocked" />
              <span class="text-sm">
                {{ t('calendars.settings.availability.overrides.markAsBlocked') }}
              </span>
            </Label>
            <Label
              class="hover:bg-accent flex cursor-pointer items-center gap-2 rounded-md border p-3"
              :class="{ 'border-primary/50 bg-primary/5': isAvailable }"
            >
              <RadioGroupItem value="available" />
              <span class="text-sm">
                {{ t('calendars.settings.availability.overrides.markAsAvailable') }}
              </span>
            </Label>
          </RadioGroup>
        </div>

        <div class="space-y-2">
          <Label>{{ t('calendars.settings.availability.overrides.selectDates') }}</Label>
          <RadioGroup
            v-if="!isEdit"
            v-model="dateMode"
            class="flex w-full gap-2"
          >
            <Label
              v-for="mode in dateModes"
              :key="mode.value"
              class="hover:bg-accent flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-md border px-3 py-1.5 text-sm"
              :class="{ 'border-primary bg-primary/5': dateMode === mode.value }"
            >
              <RadioGroupItem :value="mode.value" />
              {{ t(mode.labelKey) }}
            </Label>
          </RadioGroup>

          <div class="overflow-x-auto rounded-md border">
            <Calendar
              v-if="dateMode === 'single'"
              v-model="singleDate"
              class="w-full"
            />
            <RangeCalendar
              v-else-if="dateMode === 'range'"
              v-model="rangeDates"
              class="w-full"
            />
            <Calendar
              v-else
              v-model="multipleDates"
              multiple
              class="w-full"
            />
          </div>
          <p
            v-if="errorFor('dates')"
            class="text-destructive text-sm"
          >
            {{ errorFor('dates') }}
          </p>
          <p
            v-if="showPerDayHint"
            class="text-muted-foreground text-sm"
          >
            {{ t('calendars.settings.availability.overrides.perDayHint') }}
          </p>
        </div>

        <div class="flex items-center gap-3">
          <Switch
            id="override-all-day"
            v-model:model-value="allDay"
          />
          <Label
            for="override-all-day"
            class="cursor-pointer"
          >
            {{ t('calendars.settings.availability.overrides.allDay') }}
          </Label>
        </div>

        <div
          v-if="!allDay"
          class="grid grid-cols-2 gap-4"
        >
          <div class="space-y-2">
            <Label for="override-start-time">
              {{ t('calendars.settings.availability.overrides.startTime') }}
            </Label>
            <Input
              id="override-start-time"
              v-model="startTime"
              type="time"
            />
          </div>
          <div class="space-y-2">
            <Label for="override-end-time">
              {{ t('calendars.settings.availability.overrides.endTime') }}
            </Label>
            <Input
              id="override-end-time"
              v-model="endTime"
              type="time"
              :aria-invalid="!!errorFor('endTime')"
              :aria-describedby="errorFor('endTime') ? 'override-end-time-error' : undefined"
              :class="{ 'border-destructive': !!errorFor('endTime') }"
            />
          </div>
          <p
            v-if="errorFor('endTime')"
            id="override-end-time-error"
            class="text-destructive col-span-2 text-sm"
          >
            {{ errorFor('endTime') }}
          </p>
        </div>
      </div>

      <DialogFooter>
        <Button
          variant="outline"
          @click="emit('update:open', false)"
        >
          {{ t('common.actions.cancel') }}
        </Button>
        <Button
          :disabled="isSubmitting"
          @click="handleSubmit"
        >
          <Loader2
            v-if="isSubmitting"
            class="mr-2 h-4 w-4 animate-spin"
          />
          {{ isEdit ? t('common.actions.save') : t('common.actions.create') }}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
