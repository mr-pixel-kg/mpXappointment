<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { toTypedSchema } from '@vee-validate/zod';
import { useForm, Field as VeeField } from 'vee-validate';
import { useI18n } from 'vue-i18n';
import { z } from 'zod';
import { Loader2, Pipette, Globe, MapPin } from 'lucide-vue-next';
import { Button } from '@/components/ui/button';
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import {
  CalendarVisibility,
  type UpdateCalendarDto,
  type IANATimezone,
  type TimezoneRegion,
  TIMEZONE_REGIONS,
  getGroupedTimezones,
  formatTimezoneLabel,
  detectUserTimezone,
} from '@/types';

const { t } = useI18n();

const PRESET_COLORS: string[] = [
  '#ef4444',
  '#f97316',
  '#eab308',
  '#22c55e',
  '#14b8a6',
  '#3b82f6',
  '#8b5cf6',
  '#ec4899',
  '#6b7280',
];

const DEFAULT_COLOR = '#3b82f6';

const optionalField = <T extends z.ZodTypeAny>(schema: T) =>
  z.preprocess((val) => (val === '' || val === undefined ? undefined : val), schema.optional());

const slugTouched = ref(false);

const schema = computed(() =>
  z.object({
    name: optionalField(
      z
        .string()
        .min(1, t('calendars.validation.nameRequired'))
        .max(100, t('calendars.validation.nameMaxLength')),
    ),
    slug: optionalField(
      z
        .string()
        .min(2, t('calendars.validation.slugMinLength'))
        .max(100, t('calendars.validation.slugMaxLength'))
        .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, t('calendars.validation.slugFormat')),
    ),
    description: optionalField(z.string().max(500, t('calendars.validation.descriptionMaxLength'))),
    visibility: z.enum([CalendarVisibility.PRIVATE, CalendarVisibility.ORGANIZATION]).optional(),
    isActive: z.boolean().optional(),
  }),
);

const props = defineProps<{
  currentValues: {
    name: string;
    slug: string;
    description: string;
    color: string;
    visibility: CalendarVisibility;
    isActive: boolean;
    timezone: IANATimezone;
  };
  isOwner?: boolean;
  isLoading?: boolean;
}>();

const emit = defineEmits<{
  submit: [data: UpdateCalendarDto];
}>();

const validationSchema = computed(() => toTypedSchema(schema.value));

const selectedColor = ref<string>(props.currentValues.color || PRESET_COLORS[5] || DEFAULT_COLOR);
const selectedVisibility = ref(props.currentValues.visibility);
const isActive = ref(props.currentValues.isActive);
const selectedTimezone = ref<IANATimezone>(props.currentValues.timezone);

const isCustomColor = computed(() => !PRESET_COLORS.includes(selectedColor.value));

function handleCustomColorChange(event: Event) {
  const input = event.target as HTMLInputElement;
  selectedColor.value = input.value;
}

const groupedTimezones = computed(() => getGroupedTimezones());
const timezoneDisplayValue = computed(() => {
  if (!selectedTimezone.value) return undefined;
  return formatTimezoneLabel(selectedTimezone.value);
});

const timezoneRegionLabels: Record<TimezoneRegion, string> = {
  Africa: 'Africa',
  America: 'Americas',
  Antarctica: 'Antarctica',
  Arctic: 'Arctic',
  Asia: 'Asia',
  Atlantic: 'Atlantic',
  Australia: 'Australia',
  Europe: 'Europe',
  Indian: 'Indian Ocean',
  Pacific: 'Pacific',
};

function handleDetectTimezone() {
  selectedTimezone.value = detectUserTimezone();
}

const { handleSubmit, resetForm, meta, values, setFieldValue } = useForm({
  validationSchema,
  initialValues: {
    name: undefined,
    slug: undefined,
    description: undefined,
    visibility: undefined,
    isActive: undefined,
  },
});

watch(
  () => props.currentValues,
  (newValues) => {
    selectedColor.value = newValues.color || PRESET_COLORS[5] || DEFAULT_COLOR;
    selectedVisibility.value = newValues.visibility;
    isActive.value = newValues.isActive;
    selectedTimezone.value = newValues.timezone;
  },
);

function generateSlug(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

watch(
  () => values.name,
  (newName) => {
    if (!slugTouched.value && newName && typeof newName === 'string') {
      setFieldValue('slug', generateSlug(newName));
    }
  },
);

function handleSlugInput(value: string | number, handleChange: (val: string | undefined) => void) {
  slugTouched.value = true;
  const sanitized = String(value)
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, '');
  handleChange(sanitized || undefined);
}

const hasChanges = computed(() => {
  return (
    meta.value.dirty ||
    selectedColor.value !== props.currentValues.color ||
    selectedVisibility.value !== props.currentValues.visibility ||
    isActive.value !== props.currentValues.isActive ||
    selectedTimezone.value !== props.currentValues.timezone
  );
});

const onSubmit = handleSubmit((formValues) => {
  const data: UpdateCalendarDto = {};

  if (formValues.name) data.name = formValues.name;
  if (formValues.slug) data.slug = formValues.slug;
  if (formValues.description !== undefined) data.description = formValues.description;
  if (selectedColor.value !== props.currentValues.color) data.color = selectedColor.value;
  if (selectedVisibility.value !== props.currentValues.visibility)
    data.visibility = selectedVisibility.value;
  if (isActive.value !== props.currentValues.isActive) data.isActive = isActive.value;
  if (selectedTimezone.value !== props.currentValues.timezone)
    data.timezone = selectedTimezone.value;

  emit('submit', data);
});

defineExpose({ reset: resetForm });
</script>

<template>
  <form class="flex flex-col" @submit="onSubmit">
    <FieldGroup class="gap-6">
      <VeeField v-slot="{ value, handleChange, handleBlur, errors }" name="name">
        <Field :data-invalid="!!errors.length">
          <FieldLabel for="calendar-name">
            {{ t('calendars.settings.generalForm.name') }}
          </FieldLabel>
          <Input
            id="calendar-name"
            type="text"
            :model-value="value ?? ''"
            :placeholder="props.currentValues.name"
            :disabled="props.isLoading"
            :aria-invalid="!!errors.length"
            @update:model-value="(val) => handleChange(val || undefined)"
            @blur="handleBlur"
          />
          <FieldDescription>
            {{ t('calendars.settings.generalForm.nameDescription') }}
          </FieldDescription>
          <FieldError v-if="errors.length" :errors="errors" />
        </Field>
      </VeeField>

      <VeeField v-slot="{ value, handleChange, handleBlur, errors }" name="slug">
        <Field :data-invalid="!!errors.length">
          <FieldLabel for="calendar-slug">
            {{ t('calendars.settings.generalForm.slug') }}
          </FieldLabel>
          <Input
            id="calendar-slug"
            type="text"
            :model-value="value ?? ''"
            :placeholder="props.currentValues.slug"
            :disabled="props.isLoading"
            :aria-invalid="!!errors.length"
            @update:model-value="(val) => handleSlugInput(val, handleChange)"
            @blur="handleBlur"
          />
          <FieldDescription>
            {{ t('calendars.settings.generalForm.slugDescription') }}
          </FieldDescription>
          <FieldError v-if="errors.length" :errors="errors" />
        </Field>
      </VeeField>

      <VeeField v-slot="{ value, handleChange, handleBlur, errors }" name="description">
        <Field :data-invalid="!!errors.length">
          <FieldLabel for="calendar-description">
            {{ t('calendars.settings.generalForm.description') }}
          </FieldLabel>
          <Textarea
            id="calendar-description"
            :model-value="value ?? ''"
            :placeholder="
              props.currentValues.description ||
              t('calendars.settings.generalForm.descriptionPlaceholder')
            "
            :disabled="props.isLoading"
            :aria-invalid="!!errors.length"
            rows="3"
            @update:model-value="(val) => handleChange(val || undefined)"
            @blur="handleBlur"
          />
          <FieldDescription>
            {{ t('calendars.settings.generalForm.descriptionDescription') }}
          </FieldDescription>
          <FieldError v-if="errors.length" :errors="errors" />
        </Field>
      </VeeField>

      <Field>
        <FieldLabel>{{ t('calendars.settings.generalForm.color') }}</FieldLabel>
        <div class="flex flex-wrap gap-2">
          <button
            v-for="color in PRESET_COLORS"
            :key="color"
            type="button"
            class="h-8 w-8 rounded-full border-2 transition-all"
            :class="[
              selectedColor === color
                ? 'border-foreground scale-110'
                : 'border-transparent hover:scale-105',
            ]"
            :style="{ backgroundColor: color }"
            :disabled="props.isLoading"
            @click="selectedColor = color"
          />
          <label
            class="relative flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border-2 transition-all"
            :class="[
              isCustomColor
                ? 'border-foreground scale-110'
                : 'border-muted-foreground/50 hover:scale-105',
            ]"
            :style="isCustomColor ? { backgroundColor: selectedColor } : {}"
          >
            <Pipette v-if="!isCustomColor" class="text-muted-foreground h-4 w-4" />
            <input
              type="color"
              class="absolute h-0 w-0 opacity-0"
              :value="selectedColor"
              :disabled="props.isLoading"
              @input="handleCustomColorChange"
            />
          </label>
        </div>
        <FieldDescription>
          {{ t('calendars.settings.generalForm.colorDescription') }}
        </FieldDescription>
      </Field>

      <Field v-if="isOwner">
        <FieldLabel for="calendar-visibility">
          {{ t('calendars.settings.generalForm.visibility') }}
        </FieldLabel>
        <Select v-model="selectedVisibility" :disabled="props.isLoading">
          <SelectTrigger id="calendar-visibility" class="w-full sm:w-60">
            <SelectValue :placeholder="t('calendars.settings.generalForm.visibilityPlaceholder')" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem :value="CalendarVisibility.PRIVATE">
              {{ t('calendars.settings.generalForm.visibilityPrivate') }}
            </SelectItem>
            <SelectItem :value="CalendarVisibility.ORGANIZATION">
              {{ t('calendars.settings.generalForm.visibilityOrganization') }}
            </SelectItem>
          </SelectContent>
        </Select>
        <FieldDescription>
          {{ t('calendars.settings.generalForm.visibilityDescription') }}
        </FieldDescription>
      </Field>

      <Field>
        <FieldLabel for="calendar-timezone">
          {{ t('calendars.settings.generalForm.timezone') }}
        </FieldLabel>
        <div class="flex flex-col gap-2 sm:flex-row sm:items-center">
          <Select
            :model-value="selectedTimezone"
            :disabled="props.isLoading"
            @update:model-value="(val) => (selectedTimezone = val as IANATimezone)"
          >
            <SelectTrigger id="calendar-timezone" class="w-full sm:w-72">
              <Globe class="mr-2 h-4 w-4 shrink-0 opacity-50" />
              <SelectValue :placeholder="t('timezone.selectPlaceholder')">
                {{ timezoneDisplayValue }}
              </SelectValue>
            </SelectTrigger>
            <SelectContent class="max-h-80">
              <SelectGroup v-for="region in TIMEZONE_REGIONS" :key="region">
                <SelectLabel class="font-semibold">
                  {{ timezoneRegionLabels[region] }}
                </SelectLabel>
                <SelectItem
                  v-for="tz in groupedTimezones[region]"
                  :key="tz.value"
                  :value="tz.value"
                >
                  {{ tz.label }}
                </SelectItem>
              </SelectGroup>
            </SelectContent>
          </Select>
          <Button
            type="button"
            variant="outline"
            size="sm"
            :disabled="props.isLoading"
            @click="handleDetectTimezone"
          >
            <MapPin class="mr-2 h-4 w-4" />
            {{ t('timezone.detectButton') }}
          </Button>
        </div>
        <FieldDescription>
          {{ t('calendars.settings.generalForm.timezoneDescription') }}
        </FieldDescription>
      </Field>

      <div class="flex items-center justify-between rounded-lg border p-4">
        <div class="space-y-0.5">
          <Label for="calendar-active" class="text-base">{{
            t('calendars.settings.generalForm.isActive')
          }}</Label>
          <p class="text-muted-foreground text-sm">
            {{ t('calendars.settings.generalForm.isActiveDescription') }}
          </p>
        </div>
        <Switch id="calendar-active" v-model:model-value="isActive" :disabled="props.isLoading" />
      </div>

      <Button type="submit" class="w-fit" :disabled="!hasChanges || props.isLoading">
        <Loader2 v-if="props.isLoading" class="mr-2 h-4 w-4 animate-spin" />
        {{ props.isLoading ? t('common.status.saving') : t('common.actions.saveChanges') }}
      </Button>
    </FieldGroup>
  </form>
</template>
