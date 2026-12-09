<script setup lang="ts">
import { computed } from 'vue';
import { toTypedSchema } from '@vee-validate/zod';
import { useForm, Field as VeeField } from 'vee-validate';
import { useI18n } from 'vue-i18n';
import { z } from 'zod';
import { Loader2 } from 'lucide-vue-next';
import { Button } from '@/components/ui/button';
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';

const { t } = useI18n();

const optionalField = <T extends z.ZodTypeAny>(schema: T) =>
  z.preprocess((val) => (val === '' || val === undefined ? undefined : val), schema.optional());

const schema = computed(() =>
  z.object({
    email: optionalField(z.email()),
    username: optionalField(
      z
        .string()
        .min(3)
        .max(50)
        .regex(/^[a-zA-Z0-9_-]+$/, t('validation.usernameFormat')),
    ),
    firstName: optionalField(z.string()),
    lastName: optionalField(z.string()),
  }),
);

interface FormData {
  email?: string;
  username?: string;
  firstName?: string;
  lastName?: string;
}

const props = defineProps<{
  currentValues: {
    email: string;
    username: string;
    firstName: string;
    lastName: string;
  };
  isLoading?: boolean;
}>();

const emit = defineEmits<{
  submit: [data: FormData];
}>();

const validationSchema = computed(() => toTypedSchema(schema.value));

const { handleSubmit, resetForm, meta } = useForm({
  validationSchema,
  initialValues: {
    email: undefined,
    username: undefined,
    firstName: undefined,
    lastName: undefined,
  },
});

const onSubmit = handleSubmit((values) => {
  const data: FormData = {};
  if (values.email) data.email = values.email;
  if (values.username) data.username = values.username;
  if (values.firstName) data.firstName = values.firstName;
  if (values.lastName) data.lastName = values.lastName;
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
      <div class="grid grid-cols-2 gap-4">
        <VeeField
          v-slot="{ value, handleChange, handleBlur, errors }"
          name="firstName"
        >
          <Field :data-invalid="!!errors.length">
            <FieldLabel for="firstName">
              {{ t('settings.profile.firstName') }}
            </FieldLabel>
            <Input
              id="firstName"
              type="text"
              :model-value="value ?? ''"
              :placeholder="props.currentValues.firstName"
              :disabled="props.isLoading"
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
          name="lastName"
        >
          <Field :data-invalid="!!errors.length">
            <FieldLabel for="lastName">
              {{ t('settings.profile.lastName') }}
            </FieldLabel>
            <Input
              id="lastName"
              type="text"
              :model-value="value ?? ''"
              :placeholder="props.currentValues.lastName"
              :disabled="props.isLoading"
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
      </div>

      <VeeField
        v-slot="{ value, handleChange, handleBlur, errors }"
        name="username"
      >
        <Field :data-invalid="!!errors.length">
          <FieldLabel for="username">
            {{ t('settings.profile.username') }}
          </FieldLabel>
          <Input
            id="username"
            type="text"
            :model-value="value ?? ''"
            :placeholder="props.currentValues.username"
            :disabled="props.isLoading"
            :aria-invalid="!!errors.length"
            @update:model-value="(val) => handleChange(val || undefined)"
            @blur="handleBlur"
          />
          <FieldDescription>
            {{ t('settings.profile.usernameDescription') }}
          </FieldDescription>
          <FieldError
            v-if="errors.length"
            :errors="errors"
          />
        </Field>
      </VeeField>

      <VeeField
        v-slot="{ value, handleChange, handleBlur, errors }"
        name="email"
      >
        <Field :data-invalid="!!errors.length">
          <FieldLabel for="email">
            {{ t('settings.profile.email') }}
          </FieldLabel>
          <Input
            id="email"
            type="email"
            :model-value="value ?? ''"
            :placeholder="props.currentValues.email"
            :disabled="props.isLoading"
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

      <div class="flex justify-end">
        <Button
          type="submit"
          :disabled="!meta.dirty || props.isLoading"
        >
          <Loader2
            v-if="props.isLoading"
            class="animate-spin"
          />
          {{ props.isLoading ? t('common.status.saving') : t('common.actions.saveChanges') }}
        </Button>
      </div>
    </FieldGroup>
  </form>
</template>
