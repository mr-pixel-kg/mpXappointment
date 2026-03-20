<script setup lang="ts">
import { toTypedSchema } from '@vee-validate/zod';
import { useForm, Field as VeeField } from 'vee-validate';
import { useI18n } from 'vue-i18n';
import { RouterLink } from 'vue-router';
import { z } from 'zod';
import { Loader2 } from 'lucide-vue-next';
import { Button } from '@/components/ui/button';
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import AuthFormHeader from './AuthFormHeader.vue';
import AuthFormFooter from './AuthFormFooter.vue';

const { t } = useI18n();

const schema = z.object({
  email: z.email(t('validation.format.email')),
  password: z.string().min(1, t('validation.required', { field: t('auth.login.password') })),
});

type FormData = z.infer<typeof schema>;

const props = defineProps<{
  isLoading?: boolean;
}>();

const emit = defineEmits<{
  submit: [data: FormData];
}>();

const { handleSubmit } = useForm({
  validationSchema: toTypedSchema(schema),
  initialValues: {
    email: '',
    password: '',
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
        :title="t('auth.login.title')"
        :description="t('auth.login.description')"
      />

      <VeeField
        v-slot="{ field, errors }"
        name="email"
      >
        <Field :data-invalid="!!errors.length">
          <FieldLabel for="email">
            {{ t('auth.login.email') }}
          </FieldLabel>
          <Input
            id="email"
            v-bind="field"
            type="email"
            :placeholder="t('auth.login.emailPlaceholder')"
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
        name="password"
      >
        <Field :data-invalid="!!errors.length">
          <div class="flex items-center justify-between">
            <FieldLabel for="password">
              {{ t('auth.login.password') }}
            </FieldLabel>
            <RouterLink
              to="/auth/forgot-password"
              class="text-muted-foreground hover:text-primary text-sm underline underline-offset-4"
            >
              {{ t('auth.login.forgotPassword') }}
            </RouterLink>
          </div>
          <Input
            id="password"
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

      <Button
        type="submit"
        class="w-full"
        :disabled="props.isLoading"
      >
        <Loader2
          v-if="props.isLoading"
          class="animate-spin"
        />
        {{ props.isLoading ? t('auth.login.submitting') : t('auth.login.submit') }}
      </Button>

      <AuthFormFooter mode="login" />
    </FieldGroup>
  </form>
</template>
