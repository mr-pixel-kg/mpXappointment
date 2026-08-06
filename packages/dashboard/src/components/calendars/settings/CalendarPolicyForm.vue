<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { Loader2 } from 'lucide-vue-next';
import { Button } from '@/components/ui/button';
import { Field, FieldDescription, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import type { UpdateCalendarDto } from '@/types';

const { t } = useI18n();

interface PolicyValues {
  bufferBeforeMin: number;
  bufferAfterMin: number;
  minBookingNoticeMin: number;
  maxAdvanceBookingDays: number | null;
  allowCancellation: boolean;
  cancellationCutoffMin: number | null;
}

const props = defineProps<{
  currentValues: PolicyValues;
  isLoading?: boolean;
  disabled?: boolean;
}>();

const emit = defineEmits<{
  submit: [data: UpdateCalendarDto];
}>();

const isFormDisabled = computed(() => props.disabled || props.isLoading);

const bufferBeforeMin = ref<number | null>(props.currentValues.bufferBeforeMin);
const bufferAfterMin = ref<number | null>(props.currentValues.bufferAfterMin);
const minBookingNoticeMin = ref<number | null>(props.currentValues.minBookingNoticeMin);
const maxAdvanceBookingDays = ref<number | null>(props.currentValues.maxAdvanceBookingDays);
const allowCancellation = ref(props.currentValues.allowCancellation);
const cancellationCutoffMin = ref<number | null>(props.currentValues.cancellationCutoffMin);

watch(
  () => props.currentValues,
  (next) => {
    bufferBeforeMin.value = next.bufferBeforeMin;
    bufferAfterMin.value = next.bufferAfterMin;
    minBookingNoticeMin.value = next.minBookingNoticeMin;
    maxAdvanceBookingDays.value = next.maxAdvanceBookingDays;
    allowCancellation.value = next.allowCancellation;
    cancellationCutoffMin.value = next.cancellationCutoffMin;
  },
);

function parseNullableInt(value: string | number): number | null {
  if (value === '' || value === null || value === undefined) return null;
  const n = typeof value === 'number' ? value : Number.parseInt(String(value), 10);
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) : null;
}

function parseOptionalInt(value: string | number): number | null {
  if (value === '' || value === null || value === undefined) return null;
  const n = typeof value === 'number' ? value : Number.parseInt(String(value), 10);
  if (!Number.isFinite(n) || n < 0) return null;
  return Math.floor(n);
}

const hasChanges = computed(() => {
  const v = props.currentValues;
  return (
    (bufferBeforeMin.value ?? 0) !== v.bufferBeforeMin ||
    (bufferAfterMin.value ?? 0) !== v.bufferAfterMin ||
    (minBookingNoticeMin.value ?? 0) !== v.minBookingNoticeMin ||
    maxAdvanceBookingDays.value !== v.maxAdvanceBookingDays ||
    allowCancellation.value !== v.allowCancellation ||
    cancellationCutoffMin.value !== v.cancellationCutoffMin
  );
});

function onSubmit(event: Event) {
  event.preventDefault();
  const data: UpdateCalendarDto = {};
  const v = props.currentValues;

  const bufferBefore = bufferBeforeMin.value ?? 0;
  const bufferAfter = bufferAfterMin.value ?? 0;
  const minNotice = minBookingNoticeMin.value ?? 0;

  if (bufferBefore !== v.bufferBeforeMin) data.bufferBeforeMin = bufferBefore;
  if (bufferAfter !== v.bufferAfterMin) data.bufferAfterMin = bufferAfter;
  if (minNotice !== v.minBookingNoticeMin) data.minBookingNoticeMin = minNotice;
  if (maxAdvanceBookingDays.value !== v.maxAdvanceBookingDays)
    data.maxAdvanceBookingDays = maxAdvanceBookingDays.value;
  if (allowCancellation.value !== v.allowCancellation)
    data.allowCancellation = allowCancellation.value;
  if (cancellationCutoffMin.value !== v.cancellationCutoffMin)
    data.cancellationCutoffMin = cancellationCutoffMin.value;

  emit('submit', data);
}
</script>

<template>
  <form
    class="flex flex-col"
    @submit="onSubmit"
  >
    <FieldGroup class="gap-6">
      <div class="grid gap-6 sm:grid-cols-2">
        <Field>
          <FieldLabel for="policy-buffer-before">
            {{ t('calendars.settings.schedulingPolicy.bufferBefore.label') }}
          </FieldLabel>
          <Input
            id="policy-buffer-before"
            type="number"
            min="0"
            placeholder="0"
            :model-value="bufferBeforeMin ?? ''"
            :disabled="isFormDisabled"
            @update:model-value="(val) => (bufferBeforeMin = parseNullableInt(val))"
            @blur="bufferBeforeMin = bufferBeforeMin ?? 0"
          />
          <FieldDescription>
            {{ t('calendars.settings.schedulingPolicy.bufferBefore.description') }}
          </FieldDescription>
        </Field>

        <Field>
          <FieldLabel for="policy-buffer-after">
            {{ t('calendars.settings.schedulingPolicy.bufferAfter.label') }}
          </FieldLabel>
          <Input
            id="policy-buffer-after"
            type="number"
            min="0"
            placeholder="0"
            :model-value="bufferAfterMin ?? ''"
            :disabled="isFormDisabled"
            @update:model-value="(val) => (bufferAfterMin = parseNullableInt(val))"
            @blur="bufferAfterMin = bufferAfterMin ?? 0"
          />
          <FieldDescription>
            {{ t('calendars.settings.schedulingPolicy.bufferAfter.description') }}
          </FieldDescription>
        </Field>
      </div>

      <div class="grid gap-6 sm:grid-cols-2">
        <Field>
          <FieldLabel for="policy-min-notice">
            {{ t('calendars.settings.schedulingPolicy.minNotice.label') }}
          </FieldLabel>
          <Input
            id="policy-min-notice"
            type="number"
            min="0"
            placeholder="0"
            :model-value="minBookingNoticeMin ?? ''"
            :disabled="isFormDisabled"
            @update:model-value="(val) => (minBookingNoticeMin = parseNullableInt(val))"
            @blur="minBookingNoticeMin = minBookingNoticeMin ?? 0"
          />
          <FieldDescription>
            {{ t('calendars.settings.schedulingPolicy.minNotice.description') }}
          </FieldDescription>
        </Field>

        <Field>
          <FieldLabel for="policy-max-advance">
            {{ t('calendars.settings.schedulingPolicy.maxAdvance.label') }}
          </FieldLabel>
          <Input
            id="policy-max-advance"
            type="number"
            min="0"
            :model-value="maxAdvanceBookingDays ?? ''"
            :placeholder="t('calendars.settings.schedulingPolicy.maxAdvance.placeholder')"
            :disabled="isFormDisabled"
            @update:model-value="(val) => (maxAdvanceBookingDays = parseOptionalInt(val))"
          />
          <FieldDescription>
            {{ t('calendars.settings.schedulingPolicy.maxAdvance.description') }}
          </FieldDescription>
        </Field>
      </div>

      <div class="flex items-center justify-between rounded-lg border p-4">
        <div class="space-y-0.5">
          <Label
            for="policy-allow-cancel"
            class="text-base"
          >
            {{ t('calendars.settings.schedulingPolicy.allowCancel.label') }}
          </Label>
          <p class="text-muted-foreground text-sm">
            {{ t('calendars.settings.schedulingPolicy.allowCancel.description') }}
          </p>
        </div>
        <Switch
          id="policy-allow-cancel"
          v-model:model-value="allowCancellation"
          :disabled="isFormDisabled"
        />
      </div>

      <Field>
        <FieldLabel for="policy-cancel-cutoff">
          {{ t('calendars.settings.schedulingPolicy.cancelCutoff.label') }}
        </FieldLabel>
        <Input
          id="policy-cancel-cutoff"
          type="number"
          min="0"
          :model-value="cancellationCutoffMin ?? ''"
          :placeholder="t('calendars.settings.schedulingPolicy.cancelCutoff.placeholder')"
          :disabled="isFormDisabled || !allowCancellation"
          @update:model-value="(val) => (cancellationCutoffMin = parseOptionalInt(val))"
        />
        <FieldDescription>
          {{ t('calendars.settings.schedulingPolicy.cancelCutoff.description') }}
        </FieldDescription>
      </Field>

      <TooltipProvider v-if="props.disabled">
        <Tooltip>
          <TooltipTrigger as-child>
            <span class="w-fit">
              <Button
                type="submit"
                class="w-fit"
                disabled
              >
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
        type="submit"
        class="w-fit"
        :disabled="!hasChanges || props.isLoading"
      >
        <Loader2
          v-if="props.isLoading"
          class="mr-2 h-4 w-4 animate-spin"
        />
        {{ props.isLoading ? t('common.status.saving') : t('common.actions.saveChanges') }}
      </Button>
    </FieldGroup>
  </form>
</template>
