<script setup lang="ts">
import {
  type TemplateComponentProps,
  TemplateFieldId,
  useI18n,
  useFormatters,
  computed,
  FormStepType,
  TemplateStepType,
  isLayoutElement,
  type FormField,
} from '#imports';
import {
  Calendar,
  Clock,
  Timer,
  User,
  Mail,
  Phone,
  Building2,
  Globe,
  MapPin,
} from 'lucide-vue-next';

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

const contactFields = computed<FormField[]>(() => {
  const steps = props.schema?.steps ?? [];
  return steps
    .filter(
      (step) =>
        step.type === FormStepType.TEMPLATE && step.templateType === TemplateStepType.CONTACT_INFO,
    )
    .flatMap((step) => step.fields ?? []);
});

function textValue(fieldId: string): string {
  const value = props.values[fieldId];
  if (value === undefined || value === null) return '';
  return String(value).trim();
}

const salutation = computed(() => {
  const value = textValue(TemplateFieldId.SALUTATION);
  if (!value) return '';
  const field = contactFields.value.find((f) => f.id === TemplateFieldId.SALUTATION);
  const option = field?.options?.find((o) => o.value === value);
  return option?.label || value;
});

const fullName = computed(() =>
  [salutation.value, textValue(TemplateFieldId.FIRST_NAME), textValue(TemplateFieldId.LAST_NAME)]
    .filter(Boolean)
    .join(' '),
);

const companyLine = computed(() =>
  [textValue(TemplateFieldId.JOB_TITLE), textValue(TemplateFieldId.COMPANY)]
    .filter(Boolean)
    .join(', '),
);

const addressLine = computed(() => {
  const cityLine = [textValue(TemplateFieldId.POSTAL_CODE), textValue(TemplateFieldId.CITY)]
    .filter(Boolean)
    .join(' ');
  return [textValue(TemplateFieldId.STREET), cityLine, textValue(TemplateFieldId.COUNTRY)]
    .filter(Boolean)
    .join(', ');
});

const notes = computed(() => textValue(TemplateFieldId.NOTES));

const notesLabel = computed(
  () =>
    contactFields.value.find((f) => f.id === TemplateFieldId.NOTES)?.label ||
    t('forms.render.templates.summary.message'),
);

const hasContactData = computed(() => {
  return !!(
    fullName.value ||
    props.values[TemplateFieldId.EMAIL] ||
    props.values[TemplateFieldId.PHONE] ||
    companyLine.value ||
    textValue(TemplateFieldId.WEBSITE) ||
    addressLine.value ||
    notes.value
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
            <span class="text-sm">{{ fullName || '-' }}</span>
          </div>
          <div v-if="companyLine" class="flex items-center gap-3">
            <Building2 class="text-muted-foreground h-4 w-4" aria-hidden="true" />
            <span class="text-sm">{{ companyLine }}</span>
          </div>
          <div v-if="values[TemplateFieldId.EMAIL]" class="flex items-center gap-3">
            <Mail class="text-muted-foreground h-4 w-4" aria-hidden="true" />
            <span class="text-sm">{{ values[TemplateFieldId.EMAIL] }}</span>
          </div>
          <div v-if="values[TemplateFieldId.PHONE]" class="flex items-center gap-3">
            <Phone class="text-muted-foreground h-4 w-4" aria-hidden="true" />
            <span class="text-sm">{{ values[TemplateFieldId.PHONE] }}</span>
          </div>
          <div v-if="textValue(TemplateFieldId.WEBSITE)" class="flex items-center gap-3">
            <Globe class="text-muted-foreground h-4 w-4" aria-hidden="true" />
            <span class="text-sm break-all">{{ textValue(TemplateFieldId.WEBSITE) }}</span>
          </div>
          <div v-if="addressLine" class="flex items-start gap-3">
            <MapPin class="text-muted-foreground mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span class="text-sm">{{ addressLine }}</span>
          </div>
          <div v-if="notes" class="border-border space-y-1 border-t pt-3">
            <p class="text-muted-foreground text-sm">{{ notesLabel }}</p>
            <p class="text-sm whitespace-pre-line">{{ notes }}</p>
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
