<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { toTypedSchema } from '@vee-validate/zod';
import { useForm, Field as VeeField } from 'vee-validate';
import { useI18n } from 'vue-i18n';
import { z } from 'zod';
import { Loader2 } from 'lucide-vue-next';
import { Button } from '@/components/ui/button';
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { FormVisibility, type UpdateFormDto } from '@/types';

const { t } = useI18n();

const optionalField = <T extends z.ZodTypeAny>(schema: T) =>
  z.preprocess((val) => (val === '' || val === undefined ? undefined : val), schema.optional());

const slugTouched = ref(false);

const schema = computed(() =>
  z.object({
    name: optionalField(
      z
        .string()
        .min(1, t('forms.validation.nameRequired'))
        .max(100, t('forms.validation.nameMaxLength')),
    ),
    slug: optionalField(
      z
        .string()
        .min(2, t('calendars.validation.slugMinLength'))
        .max(100, t('calendars.validation.slugMaxLength'))
        .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, t('calendars.validation.slugFormat')),
    ),
    description: optionalField(z.string().max(500, t('forms.validation.descriptionMaxLength'))),
    visibility: z.enum([FormVisibility.PRIVATE, FormVisibility.ORGANIZATION]).optional(),
    isActive: z.boolean().optional(),
  }),
);

const props = defineProps<{
  currentValues: {
    name: string;
    slug: string;
    description: string;
    visibility: FormVisibility;
    isActive: boolean;
  };
  isOwner?: boolean;
  isLoading?: boolean;
}>();

const emit = defineEmits<{
  submit: [data: UpdateFormDto];
}>();

const validationSchema = computed(() => toTypedSchema(schema.value));

const selectedVisibility = ref(props.currentValues.visibility);
const isActive = ref(props.currentValues.isActive);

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
    selectedVisibility.value = newValues.visibility;
    isActive.value = newValues.isActive;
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
    selectedVisibility.value !== props.currentValues.visibility ||
    isActive.value !== props.currentValues.isActive
  );
});

const onSubmit = handleSubmit((formValues) => {
  const data: UpdateFormDto = {};

  if (formValues.name) data.name = formValues.name;
  if (formValues.slug) data.slug = formValues.slug;
  if (formValues.description !== undefined) data.description = formValues.description;
  if (selectedVisibility.value !== props.currentValues.visibility)
    data.visibility = selectedVisibility.value;
  if (isActive.value !== props.currentValues.isActive) data.isActive = isActive.value;

  emit('submit', data);
});

defineExpose({ reset: resetForm });
</script>

<template>
  <form class="flex flex-col" @submit="onSubmit">
    <FieldGroup class="gap-6">
      <VeeField v-slot="{ value, handleChange, handleBlur, errors }" name="name">
        <Field :data-invalid="!!errors.length">
          <FieldLabel for="form-name">
            {{ t('forms.settings.generalForm.name') }}
          </FieldLabel>
          <Input
            id="form-name"
            type="text"
            :model-value="value ?? ''"
            :placeholder="props.currentValues.name"
            :disabled="props.isLoading"
            :aria-invalid="!!errors.length"
            @update:model-value="(val) => handleChange(val || undefined)"
            @blur="handleBlur"
          />
          <FieldDescription>{{ t('forms.settings.generalForm.nameDescription') }}</FieldDescription>
          <FieldError v-if="errors.length" :errors="errors" />
        </Field>
      </VeeField>

      <VeeField v-slot="{ value, handleChange, handleBlur, errors }" name="slug">
        <Field :data-invalid="!!errors.length">
          <FieldLabel for="form-slug">
            {{ t('forms.settings.generalForm.slug') }}
          </FieldLabel>
          <Input
            id="form-slug"
            type="text"
            :model-value="value ?? ''"
            :placeholder="props.currentValues.slug"
            :disabled="props.isLoading"
            :aria-invalid="!!errors.length"
            @update:model-value="(val) => handleSlugInput(val, handleChange)"
            @blur="handleBlur"
          />
          <FieldDescription>{{ t('forms.settings.generalForm.slugDescription') }}</FieldDescription>
          <FieldError v-if="errors.length" :errors="errors" />
        </Field>
      </VeeField>

      <VeeField v-slot="{ value, handleChange, handleBlur, errors }" name="description">
        <Field :data-invalid="!!errors.length">
          <FieldLabel for="form-description">
            {{ t('forms.settings.generalForm.description') }}
          </FieldLabel>
          <Textarea
            id="form-description"
            :model-value="value ?? ''"
            :placeholder="
              props.currentValues.description ||
              t('forms.settings.generalForm.descriptionPlaceholder')
            "
            :disabled="props.isLoading"
            :aria-invalid="!!errors.length"
            rows="3"
            @update:model-value="(val) => handleChange(val || undefined)"
            @blur="handleBlur"
          />
          <FieldDescription>
            {{ t('forms.settings.generalForm.descriptionDescription') }}
          </FieldDescription>
          <FieldError v-if="errors.length" :errors="errors" />
        </Field>
      </VeeField>

      <Field v-if="isOwner">
        <FieldLabel for="form-visibility">
          {{ t('forms.settings.generalForm.visibility') }}
        </FieldLabel>
        <Select v-model="selectedVisibility" :disabled="props.isLoading">
          <SelectTrigger id="form-visibility" class="w-full sm:w-60">
            <SelectValue :placeholder="t('forms.settings.generalForm.visibilityPlaceholder')" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem :value="FormVisibility.PRIVATE">
              {{ t('forms.settings.generalForm.visibilityPrivate') }}
            </SelectItem>
            <SelectItem :value="FormVisibility.ORGANIZATION">
              {{ t('forms.settings.generalForm.visibilityOrganization') }}
            </SelectItem>
          </SelectContent>
        </Select>
        <FieldDescription>
          {{ t('forms.settings.generalForm.visibilityDescription') }}
        </FieldDescription>
      </Field>

      <div class="flex items-center justify-between rounded-lg border p-4">
        <div class="space-y-0.5">
          <Label for="form-active" class="text-base">{{
            t('forms.settings.generalForm.isActive')
          }}</Label>
          <p class="text-muted-foreground text-sm">
            {{ t('forms.settings.generalForm.isActiveDescription') }}
          </p>
        </div>
        <Switch id="form-active" v-model:model-value="isActive" :disabled="props.isLoading" />
      </div>

      <Button type="submit" class="w-fit" :disabled="!hasChanges || props.isLoading">
        <Loader2 v-if="props.isLoading" class="mr-2 h-4 w-4 animate-spin" />
        {{ props.isLoading ? t('common.status.saving') : t('common.actions.saveChanges') }}
      </Button>
    </FieldGroup>
  </form>
</template>
