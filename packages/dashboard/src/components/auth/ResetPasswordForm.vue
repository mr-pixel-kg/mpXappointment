<script setup lang="ts">
import { toTypedSchema } from '@vee-validate/zod';
import { useForm, Field as VeeField } from 'vee-validate';
import { useI18n } from 'vue-i18n';
import { z } from 'zod';
import { Loader2 } from 'lucide-vue-next';
import { Button } from '@/components/ui/button';
import { Field, FieldError, FieldGroup, FieldLabel, FieldDescription } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import AuthFormHeader from './AuthFormHeader.vue';

const { t } = useI18n();

const schema = z
  .object({
    newPassword: z
      .string()
      .min(8, t('validation.minLength', { field: t('auth.resetPassword.newPassword'), min: 8 }))
      .max(
        128,
        t('validation.maxLength', { field: t('auth.resetPassword.newPassword'), max: 128 }),
      ),
    confirmPassword: z
      .string()
      .min(1, t('validation.required', { field: t('auth.resetPassword.confirmPassword') })),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: t('validation.passwordMatch'),
    path: ['confirmPassword'],
  });

const props = defineProps<{
  isLoading?: boolean;
  token: string;
}>();

const emit = defineEmits<{
  submit: [data: { token: string; newPassword: string }];
}>();

const { handleSubmit } = useForm({
  validationSchema: toTypedSchema(schema),
  initialValues: {
    newPassword: '',
    confirmPassword: '',
  },
});

const onSubmit = handleSubmit((values) => {
  emit('submit', {
    token: props.token,
    newPassword: values.newPassword,
  });
});
</script>

<template>
  <form
    method="POST"
    class="flex flex-col"
    @submit="onSubmit"
  >
    <FieldGroup class="gap-4">
      <AuthFormHeader
        :title="t('auth.resetPassword.title')"
        :description="t('auth.resetPassword.description')"
      />

      <VeeField
        v-slot="{ field, errors }"
        name="newPassword"
      >
        <Field :data-invalid="!!errors.length">
          <FieldLabel for="newPassword">
            {{ t('auth.resetPassword.newPassword') }}
          </FieldLabel>
          <Input
            id="newPassword"
            v-bind="field"
            type="password"
            :placeholder="t('auth.resetPassword.passwordPlaceholder')"
            :disabled="props.isLoading"
            :aria-invalid="!!errors.length"
          />
          <FieldDescription>
            {{ t('auth.resetPassword.passwordDescription') }}
          </FieldDescription>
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
            {{ t('auth.resetPassword.confirmPassword') }}
          </FieldLabel>
          <Input
            id="confirmPassword"
            v-bind="field"
            type="password"
            :placeholder="t('auth.resetPassword.confirmPasswordPlaceholder')"
            :disabled="props.isLoading"
            :aria-invalid="!!errors.length"
          />
          <FieldError
            v-if="errors.length"
            :errors="errors"
          />
        </Field>
      </VeeField>

      <Button
        type="submit"
        class="w-full"
        :disabled="props.isLoading"
      >
        <Loader2
          v-if="props.isLoading"
          class="animate-spin"
        />
        {{ props.isLoading ? t('auth.resetPassword.submitting') : t('auth.resetPassword.submit') }}
      </Button>
    </FieldGroup>
  </form>
</template>
