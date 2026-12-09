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
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

const { t } = useI18n();

const optionalField = <T extends z.ZodTypeAny>(schema: T) =>
  z.preprocess((val) => (val === '' || val === undefined ? undefined : val), schema.optional());

const slugTouched = ref(false);

const schema = computed(() =>
  z.object({
    name: optionalField(
      z
        .string()
        .min(2, t('organizations.validation.nameMinLength'))
        .max(100, t('organizations.validation.nameMaxLength')),
    ),
    slug: optionalField(
      z
        .string()
        .min(2, t('organizations.validation.slugMinLength'))
        .max(100, t('organizations.validation.slugMaxLength'))
        .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, t('organizations.validation.slugFormat')),
    ),
  }),
);

interface FormData {
  name?: string;
  slug?: string;
}

const props = defineProps<{
  currentValues: {
    name: string;
    slug: string;
  };
  isLoading?: boolean;
  disabled?: boolean;
}>();

const emit = defineEmits<{
  submit: [data: FormData];
}>();

const validationSchema = computed(() => toTypedSchema(schema.value));

const { handleSubmit, resetForm, meta, values, setFieldValue } = useForm({
  validationSchema,
  initialValues: {
    name: undefined,
    slug: undefined,
  },
});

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
    setFieldValue('slug', generateSlug(newName as string));
  },
);

function handleSlugInput(value: string | number, handleChange: (val: string | undefined) => void) {
  slugTouched.value = true;
  const sanitized = String(value)
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, '');
  handleChange(sanitized || undefined);
}

const onSubmit = handleSubmit((formValues) => {
  const data: FormData = {};
  if (formValues.name) data.name = formValues.name;
  if (formValues.slug) data.slug = formValues.slug;
  emit('submit', data);
});

defineExpose({ reset: resetForm });
</script>

<template>
  <form
    class="flex flex-col"
    @submit="onSubmit"
  >
    <FieldGroup class="gap-4">
      <VeeField
        v-slot="{ value, handleChange, handleBlur, errors }"
        name="name"
      >
        <Field :data-invalid="!!errors.length">
          <FieldLabel for="org-name">
            {{ t('organizations.settings.generalForm.name') }}
          </FieldLabel>
          <Input
            id="org-name"
            type="text"
            :model-value="value ?? ''"
            :placeholder="props.currentValues.name"
            :disabled="props.isLoading || props.disabled"
            :aria-invalid="!!errors.length"
            @update:model-value="(val) => handleChange(val || undefined)"
            @blur="handleBlur"
          />
          <FieldError
            v-if="errors.length"
            :errors="errors"
          />
        </Field>
      </VeeField>

      <VeeField
        v-slot="{ value, handleChange, handleBlur, errors }"
        name="slug"
      >
        <Field :data-invalid="!!errors.length">
          <FieldLabel for="org-slug">
            {{ t('organizations.settings.generalForm.slug') }}
          </FieldLabel>
          <Input
            id="org-slug"
            type="text"
            :model-value="value ?? ''"
            :placeholder="props.currentValues.slug"
            :disabled="props.isLoading || props.disabled"
            :aria-invalid="!!errors.length"
            @update:model-value="(val) => handleSlugInput(val, handleChange)"
            @blur="handleBlur"
          />
          <FieldDescription v-if="value && value !== props.currentValues.slug">
            {{ t('common.labels.slugRenameHint') }}
          </FieldDescription>
          <FieldDescription v-else>
            {{ t('organizations.settings.generalForm.slugDescription') }}
          </FieldDescription>
          <FieldError
            v-if="errors.length"
            :errors="errors"
          />
        </Field>
      </VeeField>

      <Tooltip v-if="props.disabled">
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
        <TooltipContent>{{ t('permissions.readOnly.tooltip') }}</TooltipContent>
      </Tooltip>
      <Button
        v-else
        type="submit"
        class="w-fit"
        :disabled="!meta.dirty || props.isLoading"
      >
        <Loader2
          v-if="props.isLoading"
          class="animate-spin"
        />
        {{ props.isLoading ? t('common.status.saving') : t('common.actions.saveChanges') }}
      </Button>
    </FieldGroup>
  </form>
</template>
