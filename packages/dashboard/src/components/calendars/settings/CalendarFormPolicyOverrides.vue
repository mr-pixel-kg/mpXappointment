<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';

const { t } = useI18n();

export interface PolicyOverrideValues {
  bufferBeforeMin: number | null;
  bufferAfterMin: number | null;
  minBookingNoticeMin: number | null;
  maxAdvanceBookingDays: number | null;
  allowCancellation: boolean | null;
  cancellationCutoffMin: number | null;
}

export interface CalendarPolicyDefaults {
  bufferBeforeMin: number;
  bufferAfterMin: number;
  minBookingNoticeMin: number;
  maxAdvanceBookingDays: number | null;
  allowCancellation: boolean;
  cancellationCutoffMin: number | null;
}

const props = defineProps<{
  modelValue: PolicyOverrideValues;
  calendarDefaults: CalendarPolicyDefaults;
  disabled?: boolean;
}>();

const emit = defineEmits<{
  'update:modelValue': [value: PolicyOverrideValues];
}>();

type NumericField =
  | 'bufferBeforeMin'
  | 'bufferAfterMin'
  | 'minBookingNoticeMin'
  | 'cancellationCutoffMin'
  | 'maxAdvanceBookingDays';

const numericFields: { key: NumericField; labelKey: string; enableDefault: number }[] = [
  { key: 'bufferBeforeMin', labelKey: 'bufferBefore', enableDefault: 0 },
  { key: 'bufferAfterMin', labelKey: 'bufferAfter', enableDefault: 0 },
  { key: 'minBookingNoticeMin', labelKey: 'minNotice', enableDefault: 0 },
  { key: 'maxAdvanceBookingDays', labelKey: 'maxAdvance', enableDefault: 30 },
  { key: 'cancellationCutoffMin', labelKey: 'cancelCutoff', enableDefault: 60 },
];

function patch(partial: Partial<PolicyOverrideValues>) {
  emit('update:modelValue', { ...props.modelValue, ...partial });
}

function parseNonNegativeInt(value: string | number): number {
  const n = typeof value === 'number' ? value : Number.parseInt(value, 10);
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) : 0;
}

function inheritedLabel(field: { key: NumericField; labelKey: string }): string {
  const value = props.calendarDefaults[field.key];
  return t('calendars.settings.schedulingPolicy.inherit.placeholder', {
    value:
      value === null
        ? t(`calendars.settings.schedulingPolicy.${field.labelKey}.placeholder`)
        : value,
  });
}

function isOverridden(field: keyof PolicyOverrideValues): boolean {
  return props.modelValue[field] !== null;
}

function toggleNumeric(field: { key: NumericField; enableDefault: number }, enabled: boolean) {
  if (enabled) {
    const fallback = props.calendarDefaults[field.key];
    patch({ [field.key]: fallback ?? field.enableDefault } as Partial<PolicyOverrideValues>);
  } else {
    patch({ [field.key]: null } as Partial<PolicyOverrideValues>);
  }
}

function setNumeric(field: NumericField, value: string | number) {
  patch({ [field]: parseNonNegativeInt(value) } as Partial<PolicyOverrideValues>);
}

const cancellationOverridden = computed(() => props.modelValue.allowCancellation !== null);

function toggleCancellationOverride(enabled: boolean) {
  patch({
    allowCancellation: enabled ? props.calendarDefaults.allowCancellation : null,
  });
}

function setAllowCancellation(value: boolean) {
  patch({ allowCancellation: value });
}
</script>

<template>
  <div class="space-y-4">
    <div
      v-for="field in numericFields"
      :key="field.key"
      class="rounded-lg border p-4"
    >
      <div class="flex items-center justify-between">
        <div class="space-y-0.5 pr-4">
          <Label>{{ t(`calendars.settings.schedulingPolicy.${field.labelKey}.label`) }}</Label>
          <p class="text-muted-foreground text-sm">
            {{ t(`calendars.settings.schedulingPolicy.${field.labelKey}.description`) }}
          </p>
        </div>
        <label class="text-muted-foreground flex shrink-0 items-center gap-2 text-sm">
          {{ t('calendars.settings.schedulingPolicy.inherit.override') }}
          <Switch
            :model-value="isOverridden(field.key)"
            :disabled="props.disabled"
            @update:model-value="(val: boolean) => toggleNumeric(field, val)"
          />
        </label>
      </div>
      <Input
        v-if="isOverridden(field.key)"
        type="number"
        min="0"
        class="mt-3"
        :model-value="props.modelValue[field.key] ?? 0"
        :disabled="props.disabled"
        @update:model-value="(val) => setNumeric(field.key, val)"
      />
      <p
        v-else
        class="text-muted-foreground mt-2 text-xs"
      >
        {{ inheritedLabel(field) }}
      </p>
    </div>

    <div class="rounded-lg border p-4">
      <div class="flex items-center justify-between">
        <div class="space-y-0.5 pr-4">
          <Label>{{ t('calendars.settings.schedulingPolicy.allowCancel.label') }}</Label>
          <p class="text-muted-foreground text-sm">
            {{ t('calendars.settings.schedulingPolicy.allowCancel.description') }}
          </p>
        </div>
        <label class="text-muted-foreground flex shrink-0 items-center gap-2 text-sm">
          {{ t('calendars.settings.schedulingPolicy.inherit.override') }}
          <Switch
            :model-value="cancellationOverridden"
            :disabled="props.disabled"
            @update:model-value="toggleCancellationOverride"
          />
        </label>
      </div>
      <div
        v-if="cancellationOverridden"
        class="mt-3 flex items-center justify-between"
      >
        <span class="text-sm">{{ t('calendars.settings.schedulingPolicy.allowCancel.label') }}</span>
        <Switch
          :model-value="props.modelValue.allowCancellation ?? false"
          :disabled="props.disabled"
          @update:model-value="setAllowCancellation"
        />
      </div>
      <p
        v-else
        class="text-muted-foreground mt-2 text-xs"
      >
        {{
          t('calendars.settings.schedulingPolicy.inherit.placeholder', {
            value: props.calendarDefaults.allowCancellation
              ? t('common.actions.yes')
              : t('common.actions.no'),
          })
        }}
      </p>
    </div>
  </div>
</template>
