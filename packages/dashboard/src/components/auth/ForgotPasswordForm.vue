<script setup lang="ts">
import { toTypedSchema } from '@vee-validate/zod';
import { useForm, Field as VeeField } from 'vee-validate';
import { useI18n } from 'vue-i18n';
import { z } from 'zod';
import { Loader2 } from 'lucide-vue-next';
import { Button } from '@/components/ui/button';
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Alert, AlertDescription } from '@/components/ui/alert';
import AuthFormHeader from './AuthFormHeader.vue';
import AuthFormFooter from './AuthFormFooter.vue';

const { t } = useI18n();

const schema = z.object({
  email: z
    .string()
    .min(1, t('validation.required', { field: t('auth.forgotPassword.email') }))
    .email(t('validation.format.email')),
});

const props = defineProps<{
  isLoading?: boolean;
  isSuccess?: boolean;
}>();

const emit = defineEmits<{
  submit: [data: z.infer<typeof schema>];
}>();

const { handleSubmit } = useForm({
  validationSchema: toTypedSchema(schema),
  initialValues: {
    email: '',
  },
});

const onSubmit = handleSubmit((values) => {
  emit('submit', values);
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
        :title="t('auth.forgotPassword.title')"
        :description="t('auth.forgotPassword.description')"
      />

      <Alert v-if="props.isSuccess">
        <AlertDescription>
          {{ t('auth.forgotPassword.successMessage') }}
        </AlertDescription>
      </Alert>

      <VeeField
        v-slot="{ field, errors }"
        name="email"
      >
        <Field :data-invalid="!!errors.length">
          <FieldLabel for="email">
            {{ t('auth.forgotPassword.email') }}
          </FieldLabel>
          <Input
            id="email"
            v-bind="field"
            type="email"
            :placeholder="t('auth.forgotPassword.emailPlaceholder')"
            :disabled="props.isLoading || props.isSuccess"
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
        :disabled="props.isLoading || props.isSuccess"
      >
        <Loader2
          v-if="props.isLoading"
          class="animate-spin"
        />
        {{
          props.isLoading ? t('auth.forgotPassword.submitting') : t('auth.forgotPassword.submit')
        }}
      </Button>

      <AuthFormFooter mode="forgotPassword" />
    </FieldGroup>
  </form>
</template>
