<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { Calendar, Clock, Timer, User, Mail, Phone } from 'lucide-vue-next';
import { Separator } from '@/components/ui/separator';
import type { FormStep, FormSchema } from '@/types';
import { FormStepType } from '@/types';

const props = defineProps<{
  step: FormStep;
  schema: FormSchema;
  allValues: Record<string, unknown>;
}>();

const { t, locale } = useI18n();

function formatDate(dateStr: string): string {
  if (!dateStr) return '-';
  try {
    const date = new Date(dateStr);
    return date.toLocaleDateString(locale.value, {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  } catch {
    return dateStr;
  }
}

function formatTime(isoStr: string): string {
  if (!isoStr) return '-';
  try {
    const date = new Date(isoStr);
    return date.toLocaleTimeString(locale.value, {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
  } catch {
    return isoStr;
  }
}

function formatDuration(minutes: number | undefined): string {
  if (!minutes) return '-';
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (mins === 0) return `${hours} hour${hours > 1 ? 's' : ''}`;
  return `${hours}h ${mins}min`;
}

function formatValue(value: unknown): string {
  if (value === null || value === undefined || value === '') return '-';
  if (Array.isArray(value)) return value.join(', ');
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
}

function getCustomFieldEntries(): { label: string; value: string }[] {
  const entries: { label: string; value: string }[] = [];
  const steps = props.schema?.steps ?? [];

  for (const step of steps) {
    if (step.type === FormStepType.CUSTOM && step.fields) {
      for (const field of step.fields) {
        if (['heading', 'paragraph', 'divider'].includes(field.type)) continue;

        const value = props.allValues[field.id];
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
}

const hasDateTimeData = () => {
  return props.allValues.start_time || props.allValues.end_time || props.allValues.duration;
};

const hasContactData = () => {
  return (
    props.allValues.first_name ||
    props.allValues.last_name ||
    props.allValues.email ||
    props.allValues.phone
  );
};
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
      <div v-if="hasDateTimeData()">
        <h4 class="mb-3 text-sm font-medium">
          {{ t('forms.render.templates.summary.appointmentDetails') }}
        </h4>
        <div class="bg-muted/50 space-y-3 rounded-lg p-4">
          <div class="flex items-center gap-3">
            <Calendar class="text-muted-foreground h-4 w-4" />
            <span class="text-sm">{{ formatDate(allValues.start_time as string) }}</span>
          </div>
          <div class="flex items-center gap-3">
            <Clock class="text-muted-foreground h-4 w-4" />
            <span class="text-sm"
              >{{ formatTime(allValues.start_time as string) }} -
              {{ formatTime(allValues.end_time as string) }}</span
            >
          </div>
          <div class="flex items-center gap-3">
            <Timer class="text-muted-foreground h-4 w-4" />
            <span class="text-sm">{{ formatDuration(allValues.duration as number) }}</span>
          </div>
        </div>
      </div>

      <Separator v-if="hasDateTimeData() && hasContactData()" />

      <div v-if="hasContactData()">
        <h4 class="mb-3 text-sm font-medium">
          {{ t('forms.render.templates.summary.contactDetails') }}
        </h4>
        <div class="bg-muted/50 space-y-3 rounded-lg p-4">
          <div class="flex items-center gap-3">
            <User class="text-muted-foreground h-4 w-4" />
            <span class="text-sm">
              {{ allValues.first_name || '-' }} {{ allValues.last_name || '' }}
            </span>
          </div>
          <div v-if="allValues.email" class="flex items-center gap-3">
            <Mail class="text-muted-foreground h-4 w-4" />
            <span class="text-sm">{{ allValues.email }}</span>
          </div>
          <div v-if="allValues.phone" class="flex items-center gap-3">
            <Phone class="text-muted-foreground h-4 w-4" />
            <span class="text-sm">{{ allValues.phone }}</span>
          </div>
        </div>
      </div>

      <Separator
        v-if="(hasDateTimeData() || hasContactData()) && getCustomFieldEntries().length > 0"
      />

      <div v-if="getCustomFieldEntries().length > 0">
        <h4 class="mb-3 text-sm font-medium">
          {{ t('forms.render.templates.summary.additionalInfo') }}
        </h4>
        <div class="bg-muted/50 rounded-lg p-4">
          <dl class="grid gap-2 sm:grid-cols-2 sm:gap-4">
            <div
              v-for="entry in getCustomFieldEntries()"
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
        v-if="!hasDateTimeData() && !hasContactData() && getCustomFieldEntries().length === 0"
        class="text-muted-foreground py-8 text-center"
      >
        {{ t('forms.render.templates.summary.noData') }}
      </div>
    </div>
  </div>
</template>
