<script setup lang="ts">
import { toTypedSchema } from '@vee-validate/zod';
import { useForm, Field as VeeField } from 'vee-validate';
import { useI18n } from 'vue-i18n';
import { z } from 'zod';
import { Loader2 } from 'lucide-vue-next';
import { Button } from '@/components/ui/button';
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import AuthFormHeader from './AuthFormHeader.vue';
import AuthFormFooter from './AuthFormFooter.vue';

const { t } = useI18n();

const schema = z
  .object({
    firstName: z.string().min(1, t('validation.required', { field: t('auth.register.firstName') })),
    lastName: z.string().min(1, t('validation.required', { field: t('auth.register.lastName') })),
    username: z
      .string()
      .min(3, t('validation.minLength', { field: t('auth.register.username'), min: 3 }))
      .max(50, t('validation.maxLength', { field: t('auth.register.username'), max: 50 }))
      .regex(/^[a-zA-Z0-9_-]+$/, t('validation.usernameFormat')),
    email: z.email(t('validation.format.email')),
    password: z
      .string()
      .min(8, t('validation.minLength', { field: t('auth.register.password'), min: 8 })),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: t('validation.passwordMatch'),
    path: ['confirmPassword'],
  });

type FormData = Omit<z.infer<typeof schema>, 'confirmPassword'>;

const props = defineProps<{
  isLoading?: boolean;
}>();

const emit = defineEmits<{
  submit: [data: FormData];
}>();

const { handleSubmit } = useForm({
  validationSchema: toTypedSchema(schema),
  initialValues: {
    firstName: '',
    lastName: '',
    username: '',
    email: '',
    password: '',
    confirmPassword: '',
  },
});

const onSubmit = handleSubmit(({ confirmPassword: _, ...data }) => {
  emit('submit', data);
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
        :title="t('auth.register.title')"
        :description="t('auth.register.description')"
      />

      <div class="grid grid-cols-2 gap-4">
        <VeeField
          v-slot="{ field, errors }"
          name="firstName"
        >
          <Field :data-invalid="!!errors.length">
            <FieldLabel for="firstName">
              {{ t('auth.register.firstName') }}
            </FieldLabel>
            <Input
              id="firstName"
              v-bind="field"
              type="text"
              :placeholder="t('auth.register.firstNamePlaceholder')"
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
          name="lastName"
        >
          <Field :data-invalid="!!errors.length">
            <FieldLabel for="lastName">
              {{ t('auth.register.lastName') }}
            </FieldLabel>
            <Input
              id="lastName"
              v-bind="field"
              type="text"
              :placeholder="t('auth.register.lastNamePlaceholder')"
              :disabled="props.isLoading"
              :aria-invalid="!!errors.length"
            />
            <FieldError
              v-if="errors.length"
              :errors="errors"
            />
          </Field>
        </VeeField>
      </div>

      <VeeField
        v-slot="{ field, errors }"
        name="username"
      >
        <Field :data-invalid="!!errors.length">
          <FieldLabel for="username">
            {{ t('auth.register.username') }}
          </FieldLabel>
          <Input
            id="username"
            v-bind="field"
            type="text"
            :placeholder="t('auth.register.usernamePlaceholder')"
            :disabled="props.isLoading"
            :aria-invalid="!!errors.length"
          />
          <FieldDescription>{{ t('auth.register.usernameDescription') }}</FieldDescription>
          <FieldError
            v-if="errors.length"
            :errors="errors"
          />
        </Field>
      </VeeField>

      <VeeField
        v-slot="{ field, errors }"
        name="email"
      >
        <Field :data-invalid="!!errors.length">
          <FieldLabel for="email">
            {{ t('auth.register.email') }}
          </FieldLabel>
          <Input
            id="email"
            v-bind="field"
            type="email"
            :placeholder="t('auth.register.emailPlaceholder')"
            :disabled="props.isLoading"
            :aria-invalid="!!errors.length"
          />
          <FieldDescription>{{ t('auth.register.emailDescription') }}</FieldDescription>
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
          <FieldLabel for="password">
            {{ t('auth.register.password') }}
          </FieldLabel>
          <Input
            id="password"
            v-bind="field"
            type="password"
            :disabled="props.isLoading"
            :aria-invalid="!!errors.length"
          />
          <FieldDescription>{{ t('auth.register.passwordDescription') }}</FieldDescription>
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
            {{ t('auth.register.confirmPassword') }}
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

      <Button
        type="submit"
        class="w-full"
        :disabled="props.isLoading"
      >
        <Loader2
          v-if="props.isLoading"
          class="animate-spin"
        />
        {{ props.isLoading ? t('auth.register.submitting') : t('auth.register.submit') }}
      </Button>

      <AuthFormFooter mode="register" />
    </FieldGroup>
  </form>
</template>
