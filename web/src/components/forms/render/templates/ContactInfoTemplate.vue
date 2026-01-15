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
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
  };
  errors?: Record<string, string>;
  disabled?: boolean;
}>();

const emit = defineEmits<{
  'update:modelValue': [
    value: {
      firstName: string;
      lastName: string;
      email: string;
      phone: string;
    },
  ];
}>();

const { t } = useI18n();

const firstName = computed({
  get: () => props.modelValue?.firstName ?? '',
  set: (val) => emit('update:modelValue', { ...props.modelValue, firstName: val }),
});

const lastName = computed({
  get: () => props.modelValue?.lastName ?? '',
  set: (val) => emit('update:modelValue', { ...props.modelValue, lastName: val }),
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
          <Label for="firstName" class="flex items-center gap-1">
            {{ t('forms.render.templates.contactInfo.firstNameLabel') }}
            <span class="text-destructive">*</span>
          </Label>
          <Input
            id="firstName"
            v-model="firstName"
            type="text"
            :placeholder="t('forms.render.templates.contactInfo.firstNamePlaceholder')"
            :disabled="disabled"
            :class="{ 'border-destructive': errors?.firstName }"
          />
          <p v-if="errors?.firstName" class="text-destructive text-sm">
            {{ errors.firstName }}
          </p>
        </div>

        <div class="space-y-2">
          <Label for="lastName" class="flex items-center gap-1">
            {{ t('forms.render.templates.contactInfo.lastNameLabel') }}
            <span class="text-destructive">*</span>
          </Label>
          <Input
            id="lastName"
            v-model="lastName"
            type="text"
            :placeholder="t('forms.render.templates.contactInfo.lastNamePlaceholder')"
            :disabled="disabled"
            :class="{ 'border-destructive': errors?.lastName }"
          />
          <p v-if="errors?.lastName" class="text-destructive text-sm">
            {{ errors.lastName }}
          </p>
        </div>
      </div>

      <div class="space-y-2">
        <Label for="email" class="flex items-center gap-2">
          <Mail class="text-muted-foreground h-4 w-4" />
          {{ t('forms.render.templates.contactInfo.emailLabel') }}
          <span class="text-destructive">*</span>
        </Label>
        <Input
          id="email"
          v-model="email"
          type="email"
          :placeholder="t('forms.render.templates.contactInfo.emailPlaceholder')"
          :disabled="disabled"
          :class="{ 'border-destructive': errors?.email }"
        />
        <p v-if="errors?.email" class="text-destructive text-sm">
          {{ errors.email }}
        </p>
      </div>

      <div class="space-y-2">
        <Label for="phone" class="flex items-center gap-2">
          <Phone class="text-muted-foreground h-4 w-4" />
          {{ t('forms.render.templates.contactInfo.phoneLabel') }}
        </Label>
        <Input
          id="phone"
          v-model="phone"
          type="tel"
          :placeholder="t('forms.render.templates.contactInfo.phonePlaceholder')"
          :disabled="disabled"
          :class="{ 'border-destructive': errors?.phone }"
        />
        <p v-if="errors?.phone" class="text-destructive text-sm">
          {{ errors.phone }}
        </p>
      </div>
    </CardContent>
  </Card>
</template>
