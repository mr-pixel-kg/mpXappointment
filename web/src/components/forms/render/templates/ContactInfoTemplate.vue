<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { User, Mail, Phone } from 'lucide-vue-next';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import type { FormStep } from '@/types';

const props = defineProps<{
  step: FormStep;
  modelValue: {
    first_name: string;
    last_name: string;
    email: string;
    phone: string;
  };
  errors?: Record<string, string>;
  disabled?: boolean;
}>();

const emit = defineEmits<{
  'update:modelValue': [
    value: {
      first_name: string;
      last_name: string;
      email: string;
      phone: string;
    },
  ];
}>();

const { t } = useI18n();

const firstNameField = computed(() => props.step.fields?.find((f) => f.id === 'first_name'));
const lastNameField = computed(() => props.step.fields?.find((f) => f.id === 'last_name'));
const emailField = computed(() => props.step.fields?.find((f) => f.id === 'email'));
const phoneField = computed(() => props.step.fields?.find((f) => f.id === 'phone'));

const showPhone = computed(() => !!phoneField.value);

const firstNameLabel = computed(
  () => firstNameField.value?.label ?? t('forms.render.templates.contactInfo.firstNameLabel'),
);
const lastNameLabel = computed(
  () => lastNameField.value?.label ?? t('forms.render.templates.contactInfo.lastNameLabel'),
);
const emailLabel = computed(
  () => emailField.value?.label ?? t('forms.render.templates.contactInfo.emailLabel'),
);
const phoneLabel = computed(
  () => phoneField.value?.label ?? t('forms.render.templates.contactInfo.phoneLabel'),
);

const firstNamePlaceholder = computed(
  () =>
    firstNameField.value?.placeholder ??
    t('forms.render.templates.contactInfo.firstNamePlaceholder'),
);
const lastNamePlaceholder = computed(
  () =>
    lastNameField.value?.placeholder ?? t('forms.render.templates.contactInfo.lastNamePlaceholder'),
);
const emailPlaceholder = computed(
  () => emailField.value?.placeholder ?? t('forms.render.templates.contactInfo.emailPlaceholder'),
);
const phonePlaceholder = computed(
  () => phoneField.value?.placeholder ?? t('forms.render.templates.contactInfo.phonePlaceholder'),
);

const isFirstNameRequired = computed(() => firstNameField.value?.required !== false);
const isLastNameRequired = computed(() => lastNameField.value?.required !== false);
const isEmailRequired = computed(() => emailField.value?.required !== false);
const isPhoneRequired = computed(() => phoneField.value?.required === true);

const firstName = computed({
  get: () => props.modelValue?.first_name ?? '',
  set: (val) => emit('update:modelValue', { ...props.modelValue, first_name: val }),
});

const lastName = computed({
  get: () => props.modelValue?.last_name ?? '',
  set: (val) => emit('update:modelValue', { ...props.modelValue, last_name: val }),
});

const email = computed({
  get: () => props.modelValue?.email ?? '',
  set: (val) => emit('update:modelValue', { ...props.modelValue, email: val }),
});

const phone = computed({
  get: () => props.modelValue?.phone ?? '',
  set: (val) => emit('update:modelValue', { ...props.modelValue, phone: val }),
});
</script>

<template>
  <Card>
    <CardHeader>
      <CardTitle class="flex items-center gap-2">
        <User class="h-5 w-5" />
        {{ step.title || t('forms.render.templates.contactInfo.title') }}
      </CardTitle>
      <CardDescription v-if="step.description">
        {{ step.description }}
      </CardDescription>
    </CardHeader>
    <CardContent class="space-y-4">
      <div class="grid gap-4 sm:grid-cols-2">
        <div class="space-y-2">
          <Label for="first_name" class="flex items-center gap-1">
            {{ firstNameLabel }}
            <span v-if="isFirstNameRequired" class="text-destructive">*</span>
          </Label>
          <Input
            id="first_name"
            v-model="firstName"
            type="text"
            :placeholder="firstNamePlaceholder"
            :disabled="disabled"
            :class="{ 'border-destructive': errors?.first_name }"
          />
          <p v-if="firstNameField?.description" class="text-muted-foreground text-sm">
            {{ firstNameField.description }}
          </p>
          <p v-if="errors?.first_name" class="text-destructive text-sm">
            {{ errors.first_name }}
          </p>
        </div>

        <div class="space-y-2">
          <Label for="last_name" class="flex items-center gap-1">
            {{ lastNameLabel }}
            <span v-if="isLastNameRequired" class="text-destructive">*</span>
          </Label>
          <Input
            id="last_name"
            v-model="lastName"
            type="text"
            :placeholder="lastNamePlaceholder"
            :disabled="disabled"
            :class="{ 'border-destructive': errors?.last_name }"
          />
          <p v-if="lastNameField?.description" class="text-muted-foreground text-sm">
            {{ lastNameField.description }}
          </p>
          <p v-if="errors?.last_name" class="text-destructive text-sm">
            {{ errors.last_name }}
          </p>
        </div>
      </div>

      <div class="space-y-2">
        <Label for="email" class="flex items-center gap-2">
          <Mail class="text-muted-foreground h-4 w-4" />
          {{ emailLabel }}
          <span v-if="isEmailRequired" class="text-destructive">*</span>
        </Label>
        <Input
          id="email"
          v-model="email"
          type="email"
          :placeholder="emailPlaceholder"
          :disabled="disabled"
          :class="{ 'border-destructive': errors?.email }"
        />
        <p v-if="emailField?.description" class="text-muted-foreground text-sm">
          {{ emailField.description }}
        </p>
        <p v-if="errors?.email" class="text-destructive text-sm">
          {{ errors.email }}
        </p>
      </div>

      <div v-if="showPhone" class="space-y-2">
        <Label for="phone" class="flex items-center gap-2">
          <Phone class="text-muted-foreground h-4 w-4" />
          {{ phoneLabel }}
          <span v-if="isPhoneRequired" class="text-destructive">*</span>
        </Label>
        <Input
          id="phone"
          v-model="phone"
          type="tel"
          :placeholder="phonePlaceholder"
          :disabled="disabled"
          :class="{ 'border-destructive': errors?.phone }"
        />
        <p v-if="phoneField?.description" class="text-muted-foreground text-sm">
          {{ phoneField.description }}
        </p>
        <p v-if="errors?.phone" class="text-destructive text-sm">
          {{ errors.phone }}
        </p>
      </div>
    </CardContent>
  </Card>
</template>
