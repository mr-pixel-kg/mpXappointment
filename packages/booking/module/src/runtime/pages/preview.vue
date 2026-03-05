<script setup lang="ts">
import {
  ref,
  computed,
  useRuntimeConfig,
  useSeoMeta,
  showError,
  getAllFields,
  getAllTemplates,
  FormFieldType,
  FormStepType,
  TemplateStepType,
  type FormField,
  type FormStep,
  type FormSchema,
  type DateTimeSelectConfig,
  type ContactInfoConfig,
  definePageMeta,
} from '#imports';

definePageMeta({ layout: false });

const config = useRuntimeConfig();

if (!config.public.enablePreviewPage && import.meta.server) {
  showError({ statusCode: 404, statusMessage: 'Page Not Found' });
}

useSeoMeta({ robots: 'noindex, nofollow' });

const siteName = (config.public.siteName as string) || 'Appointment Booking';

const fieldValues = ref<Record<string, unknown>>({
  'preview-text': 'Max Mustermann',
  'preview-email': 'max@example.com',
  'preview-phone': '+43 1 234 5678',
  'preview-number': 42,
  'preview-textarea': 'Looking forward to it!',
  'preview-select': 'option-b',
  'preview-multiselect': ['option-a', 'option-c'],
  'preview-radio': 'option-a',
  'preview-checkbox': ['option-b'],
  'preview-rating': 4,
  'preview-date': null,
  'preview-time': null,
  'preview-datetime': null,
});

const sampleOptions = [
  { value: 'option-a', label: 'Option A' },
  { value: 'option-b', label: 'Option B' },
  { value: 'option-c', label: 'Option C' },
];

const mockFields: FormField[] = [
  {
    id: 'preview-text',
    type: FormFieldType.TEXT,
    label: 'Full Name',
    placeholder: 'Enter your name',
  },
  {
    id: 'preview-email',
    type: FormFieldType.EMAIL,
    label: 'Email',
    placeholder: 'you@example.com',
  },
  { id: 'preview-phone', type: FormFieldType.PHONE, label: 'Phone', placeholder: '+43 1 234 5678' },
  { id: 'preview-number', type: FormFieldType.NUMBER, label: 'Number', placeholder: '0' },
  {
    id: 'preview-textarea',
    type: FormFieldType.TEXTAREA,
    label: 'Message',
    placeholder: 'Your message...',
  },
  { id: 'preview-select', type: FormFieldType.SELECT, label: 'Select', options: sampleOptions },
  {
    id: 'preview-multiselect',
    type: FormFieldType.MULTISELECT,
    label: 'Multi Select',
    options: sampleOptions,
  },
  {
    id: 'preview-radio',
    type: FormFieldType.RADIO,
    label: 'Radio',
    options: sampleOptions,
    columns: 3,
  },
  {
    id: 'preview-checkbox',
    type: FormFieldType.CHECKBOX,
    label: 'Checkbox',
    options: sampleOptions,
    columns: 3,
  },
  {
    id: 'preview-rating',
    type: FormFieldType.RATING,
    label: 'Rating',
    rateType: 'stars',
    rateMin: 1,
    rateMax: 5,
  },
  { id: 'preview-date', type: FormFieldType.DATE, label: 'Date' },
  { id: 'preview-time', type: FormFieldType.TIME, label: 'Time' },
  { id: 'preview-datetime', type: FormFieldType.DATETIME, label: 'Date & Time' },
  {
    id: 'preview-heading',
    type: FormFieldType.HEADING,
    label: 'Heading',
    content: 'Section Heading',
    description: 'Description text',
  },
  {
    id: 'preview-paragraph',
    type: FormFieldType.PARAGRAPH,
    label: 'Paragraph',
    content: 'Informational text within the form.',
  },
  { id: 'preview-divider', type: FormFieldType.DIVIDER, label: 'Divider' },
];

const templateSteps: FormStep[] = [
  {
    id: 'preview-datetime-select',
    type: FormStepType.TEMPLATE,
    templateType: TemplateStepType.DATE_TIME_SELECT,
    title: 'Date & Time Selection',
    templateConfig: {
      defaultDuration: 30,
      allowedDurations: [15, 30, 60],
      workingHoursStart: 9,
      workingHoursEnd: 17,
    } as DateTimeSelectConfig,
  },
  {
    id: 'preview-contact-info',
    type: FormStepType.TEMPLATE,
    templateType: TemplateStepType.CONTACT_INFO,
    title: 'Contact Information',
    templateConfig: {
      showPhone: true,
    } as ContactInfoConfig,
  },
];

const templateSchema: FormSchema = {
  steps: templateSteps,
  settings: {},
};

const registeredFields = computed(() => getAllFields());
const registeredTemplates = computed(() => getAllTemplates());

const fieldOverrideCount = computed(() => {
  const defaults = new Set([
    FormFieldType.TEXT,
    FormFieldType.EMAIL,
    FormFieldType.PHONE,
    FormFieldType.NUMBER,
    FormFieldType.TEXTAREA,
    FormFieldType.SELECT,
    FormFieldType.MULTISELECT,
    FormFieldType.RADIO,
    FormFieldType.CHECKBOX,
    FormFieldType.RATING,
    FormFieldType.DATE,
    FormFieldType.TIME,
    FormFieldType.DATETIME,
    FormFieldType.HEADING,
    FormFieldType.PARAGRAPH,
    FormFieldType.DIVIDER,
  ]);
  let count = 0;
  for (const key of registeredFields.value.keys()) {
    if (!defaults.has(key as FormFieldType)) count++;
  }
  return count;
});
</script>

<template>
  <div class="bg-background text-foreground p-8">
    <header class="mb-6 flex items-center gap-3">
      <Avatar class="size-10 shrink-0">
        <AvatarImage src="/preview-avatar.png" :alt="siteName" />
        <AvatarFallback>{{ siteName.slice(0, 2).toUpperCase() }}</AvatarFallback>
      </Avatar>
      <div class="min-w-0 flex-1">
        <h1 class="truncate text-lg leading-tight font-bold">{{ siteName }}</h1>
        <p class="text-muted-foreground text-xs">
          v{{ config.public.appVersion }} &middot; {{ registeredFields.size }} fields &middot;
          {{ registeredTemplates.size }} templates
          <template v-if="fieldOverrideCount > 0">
            &middot; {{ fieldOverrideCount }} custom
          </template>
        </p>
      </div>
    </header>

    <section class="mb-8">
      <h2 class="section-label">Fields</h2>
      <div class="grid grid-cols-[repeat(auto-fill,minmax(20rem,1fr))] gap-3">
        <div v-for="field in mockFields" :key="field.id" class="flex flex-col">
          <span class="type-label">{{ field.label }}</span>
          <Card class="flex-1">
            <CardContent>
              <FieldRenderer
                :field="field"
                :model-value="fieldValues[field.id]"
                @update:model-value="fieldValues[field.id] = $event"
              />
            </CardContent>
          </Card>
        </div>
      </div>
    </section>

    <section>
      <h2 class="section-label">Templates</h2>
      <div class="grid grid-cols-[repeat(auto-fill,minmax(28rem,1fr))] gap-4">
        <div v-for="step in templateSteps" :key="step.id">
          <span class="type-label">{{ step.title }}</span>
          <Card>
            <CardContent>
              <div class="template-inner">
                <StepRenderer
                  :step="step"
                  :schema="templateSchema"
                  :values="fieldValues"
                  :errors="{}"
                  :preview-mode="true"
                  @update:value="(id: string, val: unknown) => (fieldValues[id] = val)"
                />
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.section-label {
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  opacity: 0.45;
  margin-bottom: 8px;
}

.type-label {
  display: block;
  font-size: 9px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  opacity: 0.3;
  line-height: 1.2;
  margin-bottom: 4px;
}

:deep([role='alert']) {
  display: none;
}

.template-inner {
  zoom: 0.65;
}

.template-inner :deep(header.text-center) {
  display: none;
}
</style>
