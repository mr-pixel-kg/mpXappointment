<script setup lang="ts">
import { computed } from 'vue';
import { toTypedSchema } from '@vee-validate/zod';
import { useForm, Field as VeeField } from 'vee-validate';
import { useI18n } from 'vue-i18n';
import { z } from 'zod';
import { Loader2 } from 'lucide-vue-next';
import { Button } from '@/components/ui/button';
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';

const { t } = useI18n();

const schema = computed(() =>
  z
    .object({
      currentPassword: z.string().min(1),
      newPassword: z.string().min(8),
      confirmPassword: z.string(),
    })
    .refine((data) => data.newPassword === data.confirmPassword, {
      message: t('validation.passwordMatch'),
      path: ['confirmPassword'],
    }),
);

interface FormData {
  currentPassword: string;
  newPassword: string;
}

const props = defineProps<{
  isLoading?: boolean;
}>();

const emit = defineEmits<{
  submit: [data: FormData];
}>();

const validationSchema = computed(() => toTypedSchema(schema.value));

const { handleSubmit, resetForm, meta, values } = useForm({
  validationSchema,
  initialValues: {
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  },
});

const onSubmit = handleSubmit((formValues) => {
  emit('submit', {
    currentPassword: formValues.currentPassword,
    newPassword: formValues.newPassword,
  });
});

const canSubmit = computed(
  () =>
    values.currentPassword &&
    values.newPassword &&
    values.confirmPassword &&
    meta.value.valid &&
    !props.isLoading,
);

defineExpose({ reset: resetForm });
</script>

<template>
  <form
    class="flex flex-col"
    @submit="onSubmit"
  >
    <FieldGroup class="gap-4">
      <VeeField
        v-slot="{ field, errors }"
        name="currentPassword"
      >
        <Field :data-invalid="!!errors.length">
          <FieldLabel for="currentPassword">
            {{ t('settings.password.current') }}
          </FieldLabel>
          <Input
            id="currentPassword"
            v-bind="field"
            type="password"
            :disabled="props.isLoading"
            :aria-invalid="!!errors.length"
          />
          <FieldError
            v-if="errors.length"
            :errors="errors"
          />
        </Field>
      </VeeField>

      <VeeField
        v-slot="{ field, errors }"
        name="newPassword"
      >
        <Field :data-invalid="!!errors.length">
          <FieldLabel for="newPassword">
            {{ t('settings.password.new') }}
          </FieldLabel>
          <Input
            id="newPassword"
            v-bind="field"
            type="password"
            :disabled="props.isLoading"
            :aria-invalid="!!errors.length"
          />
          <FieldError
            v-if="errors.length"
            :errors="errors"
          />
        </Field>
      </VeeField>

      <VeeField
        v-slot="{ field, errors }"
        name="confirmPassword"
      >
        <Field :data-invalid="!!errors.length">
          <FieldLabel for="confirmPassword">
            {{ t('settings.password.confirm') }}
          </FieldLabel>
          <Input
            id="confirmPassword"
            v-bind="field"
            type="password"
            :disabled="props.isLoading"
            :aria-invalid="!!errors.length"
          />
          <FieldError
            v-if="errors.length"
            :errors="errors"
          />
        </Field>
      </VeeField>

      <div class="flex justify-end">
        <Button
          type="submit"
          :disabled="!canSubmit"
        >
          <Loader2
            v-if="props.isLoading"
            class="animate-spin"
          />
          {{ props.isLoading ? t('common.status.updating') : t('settings.password.updateButton') }}
        </Button>
      </div>
    </FieldGroup>
  </form>
</template>
