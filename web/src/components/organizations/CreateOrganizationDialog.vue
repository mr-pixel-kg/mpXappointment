<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { toTypedSchema } from '@vee-validate/zod';
import { useForm, Field as VeeField } from 'vee-validate';
import { useI18n } from 'vue-i18n';
import { z } from 'zod';
import { Loader2 } from 'lucide-vue-next';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import type { CreateOrganizationDto } from '@/types';

const { t } = useI18n();

const props = defineProps<{
  open: boolean;
  isLoading?: boolean;
}>();

const emit = defineEmits<{
  'update:open': [value: boolean];
  submit: [data: CreateOrganizationDto];
}>();

const slugTouched = ref(false);

const schema = computed(() =>
  z.object({
    name: z
      .string()
      .min(2, t('organizations.validation.nameMinLength'))
      .max(100, t('organizations.validation.nameMaxLength')),
    slug: z
      .string()
      .min(2, t('organizations.validation.slugMinLength'))
      .max(100, t('organizations.validation.slugMaxLength'))
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, t('organizations.validation.slugFormat')),
  }),
);

const validationSchema = computed(() => toTypedSchema(schema.value));

const { handleSubmit, resetForm, meta, values, setFieldValue } = useForm({
  validationSchema,
  initialValues: {
    name: '',
    slug: '',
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
    if (!slugTouched.value && newName) {
      setFieldValue('slug', generateSlug(newName));
    }
  },
);

watch(
  () => props.open,
  (isOpen) => {
    if (!isOpen) {
      resetForm();
      slugTouched.value = false;
    }
  },
);

function handleSlugInput(value: string, handleChange: (val: string) => void) {
  slugTouched.value = true;
  const sanitized = value.toLowerCase().replace(/[^a-z0-9-]/g, '');
  handleChange(sanitized);
}

const onSubmit = handleSubmit((formValues) => {
  emit('submit', {
    name: formValues.name,
    slug: formValues.slug,
  });
});

function close() {
  emit('update:open', false);
}

const canSubmit = computed(() => meta.value.valid && meta.value.dirty);
</script>

<template>
  <Dialog :open="open" @update:open="close">
    <DialogContent class="sm:max-w-md">
      <DialogHeader>
        <DialogTitle>{{ t('organizations.create.title') }}</DialogTitle>
        <DialogDescription>
          {{ t('organizations.create.description') }}
        </DialogDescription>
      </DialogHeader>

      <form @submit="onSubmit">
        <FieldGroup class="gap-4 py-4">
          <VeeField v-slot="{ value, handleChange, handleBlur, errors }" name="name">
            <Field :data-invalid="!!errors.length">
              <FieldLabel for="org-name">{{ t('organizations.create.nameLabel') }}</FieldLabel>
              <Input
                id="org-name"
                type="text"
                :model-value="value ?? ''"
                :placeholder="t('organizations.create.namePlaceholder')"
                :disabled="props.isLoading"
                :aria-invalid="!!errors.length"
                @update:model-value="handleChange"
                @blur="handleBlur"
              />
              <FieldDescription>
                {{ t('organizations.create.nameDescription') }}
              </FieldDescription>
              <FieldError v-if="errors.length" :errors="errors" />
            </Field>
          </VeeField>

          <VeeField v-slot="{ value, handleChange, handleBlur, errors }" name="slug">
            <Field :data-invalid="!!errors.length">
              <FieldLabel for="org-slug">{{ t('organizations.create.slugLabel') }}</FieldLabel>
              <Input
                id="org-slug"
                type="text"
                :model-value="value ?? ''"
                :placeholder="t('organizations.create.slugPlaceholder')"
                :disabled="props.isLoading"
                :aria-invalid="!!errors.length"
                @update:model-value="(val) => handleSlugInput(val, handleChange)"
                @blur="handleBlur"
              />
              <FieldDescription>
                {{ t('organizations.create.slugDescription') }}
              </FieldDescription>
              <FieldError v-if="errors.length" :errors="errors" />
            </Field>
          </VeeField>
        </FieldGroup>

        <DialogFooter>
          <Button type="button" variant="outline" :disabled="props.isLoading" @click="close">
            {{ t('common.cancel') }}
          </Button>
          <Button type="submit" :disabled="!canSubmit || props.isLoading">
            <Loader2 v-if="props.isLoading" class="animate-spin" />
            {{
              props.isLoading
                ? t('organizations.create.creating')
                : t('organizations.create.submit')
            }}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>
</template>
