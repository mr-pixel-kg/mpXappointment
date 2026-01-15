<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { toTypedSchema } from '@vee-validate/zod';
import { Form as VeeForm, Field as VeeField } from 'vee-validate';
import { useI18n } from 'vue-i18n';
import { z } from 'zod';
import { Loader2 } from 'lucide-vue-next';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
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
import { FormVisibility, type CreateFormDto } from '@/types';

const { t } = useI18n();

const props = defineProps<{
  open: boolean;
  loading?: boolean;
}>();

const emit = defineEmits<{
  'update:open': [value: boolean];
  submit: [data: CreateFormDto];
}>();

const formKey = ref(0);

const schema = computed(() =>
  z.object({
    name: z
      .string()
      .min(1, t('forms.validation.nameRequired'))
      .max(100, t('forms.validation.nameMaxLength')),
    description: z.string().max(500, t('forms.validation.descriptionMaxLength')).optional(),
    visibility: z.enum([FormVisibility.PRIVATE, FormVisibility.ORGANIZATION]),
  }),
);

const validationSchema = computed(() => toTypedSchema(schema.value));

const initialValues = {
  name: '',
  description: '',
  visibility: FormVisibility.PRIVATE,
};

function onSubmit(values: { name?: string; description?: string; visibility?: string }) {
  emit('submit', {
    name: values.name!,
    description: values.description || undefined,
    visibility: values.visibility as FormVisibility,
  });
}

function close() {
  emit('update:open', false);
}

watch(
  () => props.open,
  (isOpen) => {
    if (!isOpen) {
      formKey.value++;
    }
  },
);
</script>

<template>
  <Dialog :open="open" @update:open="close">
    <DialogContent class="sm:max-w-md">
      <DialogHeader>
        <DialogTitle>{{ t('forms.create.title') }}</DialogTitle>
        <DialogDescription>{{ t('forms.create.description') }}</DialogDescription>
      </DialogHeader>

      <VeeForm
        :key="formKey"
        v-slot="{ meta }"
        :validation-schema="validationSchema"
        :initial-values="initialValues"
        @submit="onSubmit"
      >
        <FieldGroup class="gap-4 py-4">
          <VeeField v-slot="{ value, handleChange, handleBlur, errors }" name="name">
            <Field :data-invalid="!!errors.length">
              <FieldLabel for="form-name">
                {{ t('forms.create.nameLabel') }}
              </FieldLabel>
              <Input
                id="form-name"
                type="text"
                :model-value="value ?? ''"
                :placeholder="t('forms.create.namePlaceholder')"
                :disabled="props.loading"
                :aria-invalid="!!errors.length"
                @update:model-value="handleChange"
                @blur="handleBlur"
              />
              <FieldDescription>{{ t('forms.create.nameDescription') }}</FieldDescription>
              <FieldError v-if="errors.length" :errors="errors" />
            </Field>
          </VeeField>

          <VeeField v-slot="{ value, handleChange, handleBlur, errors }" name="description">
            <Field :data-invalid="!!errors.length">
              <FieldLabel for="form-description">
                {{ t('forms.create.descriptionLabel') }}
              </FieldLabel>
              <Textarea
                id="form-description"
                :model-value="value ?? ''"
                :placeholder="t('forms.create.descriptionPlaceholder')"
                :disabled="props.loading"
                :aria-invalid="!!errors.length"
                rows="3"
                @update:model-value="handleChange"
                @blur="handleBlur"
              />
              <FieldDescription>{{ t('forms.create.descriptionDescription') }}</FieldDescription>
              <FieldError v-if="errors.length" :errors="errors" />
            </Field>
          </VeeField>

          <VeeField v-slot="{ value, handleChange, errors }" name="visibility">
            <Field :data-invalid="!!errors.length">
              <FieldLabel for="form-visibility">
                {{ t('forms.create.visibilityLabel') }}
              </FieldLabel>
              <Select
                :model-value="value"
                :disabled="props.loading"
                @update:model-value="handleChange"
              >
                <SelectTrigger id="form-visibility">
                  <SelectValue :placeholder="t('forms.create.visibilityPlaceholder')" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem :value="FormVisibility.PRIVATE">
                    {{ t('forms.visibility.private') }}
                  </SelectItem>
                  <SelectItem :value="FormVisibility.ORGANIZATION">
                    {{ t('forms.visibility.organization') }}
                  </SelectItem>
                </SelectContent>
              </Select>
              <FieldDescription>{{ t('forms.create.visibilityDescription') }}</FieldDescription>
              <FieldError v-if="errors.length" :errors="errors" />
            </Field>
          </VeeField>
        </FieldGroup>

        <div class="flex justify-end gap-3 pt-4">
          <Button type="button" variant="outline" :disabled="props.loading" @click="close">
            {{ t('common.actions.cancel') }}
          </Button>
          <Button type="submit" :disabled="!meta.dirty || props.loading">
            <Loader2 v-if="props.loading" class="mr-2 h-4 w-4 animate-spin" />
            {{ props.loading ? t('common.status.creating') : t('forms.create.submit') }}
          </Button>
        </div>
      </VeeForm>
    </DialogContent>
  </Dialog>
</template>
