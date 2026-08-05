<script setup lang="ts">
import {
  type TemplateComponentProps,
  TemplateFieldId,
  useI18n,
  useFormatters,
  computed,
  FormStepType,
  isLayoutElement,
} from '#imports';
import { Calendar, Clock, Timer, User, Mail, Phone } from 'lucide-vue-next';

const props = defineProps<TemplateComponentProps>();

defineEmits<{
  'update:value': [fieldId: string, value: unknown];
}>();

const { t } = useI18n();
const { formatDate, formatDateRange, formatTime, isoToLocalDateString } = useFormatters();

function formatDuration(minutes: number | undefined): string {
  if (!minutes) return '-';
  if (minutes < 60) return t('forms.render.templates.summary.duration.minutes', { count: minutes });
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (mins === 0) return t('forms.render.templates.summary.duration.hours', { count: hours });
  return t('forms.render.templates.summary.duration.hoursAndMinutes', { hours, minutes: mins });
}

const isSpan = computed(() => {
  const start = props.values[TemplateFieldId.START_TIME] as string | undefined;
  const end = props.values[TemplateFieldId.END_TIME] as string | undefined;
  if (!start || !end) return false;
  return isoToLocalDateString(start) !== isoToLocalDateString(end);
});

const spanLabel = computed(() => {
  const start = props.values[TemplateFieldId.START_TIME] as string | undefined;
  const end = props.values[TemplateFieldId.END_TIME] as string | undefined;
  if (!start || !end) return '';
  return (props.values[TemplateFieldId.DATE] as string | undefined) || formatDateRange(start, end);
});

const spanDayCount = computed(() => {
  const start = props.values[TemplateFieldId.START_TIME] as string | undefined;
  const end = props.values[TemplateFieldId.END_TIME] as string | undefined;
  if (!start || !end) return 0;
  const startDate = new Date(isoToLocalDateString(start));
  const endDate = new Date(isoToLocalDateString(end));
  return Math.round((endDate.getTime() - startDate.getTime()) / 86_400_000) + 1;
});

function formatValue(value: unknown): string {
  if (value === null || value === undefined || value === '') return '-';
  if (Array.isArray(value)) return value.join(', ');
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
}

const customFieldEntries = computed(() => {
  const entries: { label: string; value: string }[] = [];
  const steps = props.schema?.steps ?? [];

  for (const step of steps) {
    if (step.type === FormStepType.CUSTOM && step.fields) {
      for (const field of step.fields) {
        if (isLayoutElement(field.type)) continue;

        const value = props.values[field.id];
        if (value !== undefined && value !== null && value !== '') {
          entries.push({
            label: field.label,
            value: formatValue(value),
          });
        }
      }
    }
  }

  return entries;
});

const hasDateTimeData = computed(() => {
  return !!(
    props.values[TemplateFieldId.START_TIME] ||
    props.values[TemplateFieldId.END_TIME] ||
    props.values[TemplateFieldId.DURATION]
  );
});

const hasContactData = computed(() => {
  return !!(
    props.values[TemplateFieldId.FIRST_NAME] ||
    props.values[TemplateFieldId.LAST_NAME] ||
    props.values[TemplateFieldId.EMAIL] ||
    props.values[TemplateFieldId.PHONE]
  );
});
</script>

<template>
  <div class="space-y-6">
    <header class="text-center">
      <h2 class="text-2xl font-semibold">
        {{ step.title || t('forms.render.templates.summary.title') }}
      </h2>
      <p v-if="step.description" class="text-muted-foreground">
        {{ step.description }}
      </p>
      <p v-else class="text-muted-foreground">
        {{ t('forms.render.templates.summary.description') }}
      </p>
    </header>

    <div class="space-y-6">
      <div v-if="hasDateTimeData">
        <h4 class="mb-3 text-sm font-medium">
          {{ t('forms.render.templates.summary.appointmentDetails') }}
        </h4>
        <div v-if="isSpan" class="bg-muted/50 space-y-3 rounded-lg p-4">
          <div class="flex items-center gap-3">
            <Calendar class="text-muted-foreground h-4 w-4" aria-hidden="true" />
            <span class="text-sm">{{ spanLabel }}</span>
          </div>
          <div class="flex items-center gap-3">
            <Timer class="text-muted-foreground h-4 w-4" aria-hidden="true" />
            <span class="text-sm">{{
              t('forms.render.templates.summary.duration.days', { count: spanDayCount })
            }}</span>
          </div>
        </div>
        <div v-else class="bg-muted/50 space-y-3 rounded-lg p-4">
          <div class="flex items-center gap-3">
            <Calendar class="text-muted-foreground h-4 w-4" aria-hidden="true" />
            <span class="text-sm">{{
              formatDate(values[TemplateFieldId.START_TIME] as string)
            }}</span>
          </div>
          <div class="flex items-center gap-3">
            <Clock class="text-muted-foreground h-4 w-4" aria-hidden="true" />
            <span class="text-sm"
              >{{ formatTime(values[TemplateFieldId.START_TIME] as string) }} -
              {{ formatTime(values[TemplateFieldId.END_TIME] as string) }}</span
            >
          </div>
          <div class="flex items-center gap-3">
            <Timer class="text-muted-foreground h-4 w-4" aria-hidden="true" />
            <span class="text-sm">{{
              formatDuration(values[TemplateFieldId.DURATION] as number)
            }}</span>
          </div>
        </div>
      </div>

      <Separator v-if="hasDateTimeData && hasContactData" />

      <div v-if="hasContactData">
        <h4 class="mb-3 text-sm font-medium">
          {{ t('forms.render.templates.summary.contactDetails') }}
        </h4>
        <div class="bg-muted/50 space-y-3 rounded-lg p-4">
          <div class="flex items-center gap-3">
            <User class="text-muted-foreground h-4 w-4" aria-hidden="true" />
            <span class="text-sm">
              {{ values[TemplateFieldId.FIRST_NAME] || '-' }}
              {{ values[TemplateFieldId.LAST_NAME] || '' }}
            </span>
          </div>
          <div v-if="values[TemplateFieldId.EMAIL]" class="flex items-center gap-3">
            <Mail class="text-muted-foreground h-4 w-4" aria-hidden="true" />
            <span class="text-sm">{{ values[TemplateFieldId.EMAIL] }}</span>
          </div>
          <div v-if="values[TemplateFieldId.PHONE]" class="flex items-center gap-3">
            <Phone class="text-muted-foreground h-4 w-4" aria-hidden="true" />
            <span class="text-sm">{{ values[TemplateFieldId.PHONE] }}</span>
          </div>
        </div>
      </div>

      <Separator v-if="(hasDateTimeData || hasContactData) && customFieldEntries.length > 0" />

      <div v-if="customFieldEntries.length > 0">
        <h4 class="mb-3 text-sm font-medium">
          {{ t('forms.render.templates.summary.additionalInfo') }}
        </h4>
        <div class="bg-muted/50 rounded-lg p-4">
          <dl class="grid gap-2 sm:grid-cols-2 sm:gap-4">
            <div
              v-for="entry in customFieldEntries"
              :key="entry.label"
              class="flex flex-col gap-1 sm:flex-row sm:justify-between sm:gap-4"
            >
              <dt class="text-muted-foreground text-sm">
                {{ entry.label }}
              </dt>
              <dd class="text-sm font-medium sm:text-right">
                {{ entry.value }}
              </dd>
            </div>
          </dl>
        </div>
      </div>

      <div
        v-if="!hasDateTimeData && !hasContactData && customFieldEntries.length === 0"
        class="text-muted-foreground py-8 text-center"
      >
        {{ t('forms.render.templates.summary.noData') }}
      </div>
    </div>
  </div>
</template>
