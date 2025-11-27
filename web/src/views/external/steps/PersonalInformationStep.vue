<template>
  <div class="space-y-6">
    <header class="text-center space-y-2">
      <div
        class="mx-auto w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mb-2"
      >
        <User class="w-6 h-6 text-primary" />
      </div>
      <h2 class="text-2xl font-bold tracking-tight">
        {{ step.config?.title }}
      </h2>
      <p class="text-muted-foreground text-sm">
        {{ step.config?.description }}
      </p>
    </header>

    <form @submit.prevent>
      <div class="space-y-4">
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <!-- First Name -->
          <div class="space-y-2">
            <label class="text-sm font-medium leading-none">
              {{ step.config?.firstNameLabel }}
              <span class="text-destructive">*</span>
            </label>
            <div class="relative">
              <User
                class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground"
              />
              <Input
                v-model="firstName"
                :placeholder="
                  t('external.steps.personalInfo.firstNamePlaceholder')
                "
                class="pl-10"
                autocomplete="given-name"
              />
            </div>
          </div>

          <!-- Last Name -->
          <div class="space-y-2">
            <label class="text-sm font-medium leading-none">
              {{ step.config?.lastNameLabel }}
              <span class="text-destructive">*</span>
            </label>
            <div class="relative">
              <User
                class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground"
              />
              <Input
                v-model="lastName"
                :placeholder="
                  t('external.steps.personalInfo.lastNamePlaceholder')
                "
                class="pl-10"
                autocomplete="family-name"
              />
            </div>
          </div>
        </div>

        <!-- Email -->
        <div class="space-y-2">
          <label class="text-sm font-medium leading-none">
            {{ step.config?.emailAddressLabel }}
            <span class="text-destructive">*</span>
          </label>
          <div class="relative">
            <Mail
              class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground"
            />
            <Input
              v-model="email"
              type="email"
              :placeholder="t('external.steps.personalInfo.emailPlaceholder')"
              class="pl-10"
              autocomplete="email"
            />
          </div>
        </div>

        <!-- Phone - Only show if includePhone is true -->
        <div v-if="includePhone" class="space-y-2">
          <label class="text-sm font-medium leading-none">
            {{ step.config?.phoneNumberLabel }}
            <span v-if="requirePhone" class="text-destructive">*</span>
          </label>
          <div class="relative">
            <Phone
              class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground"
            />
            <Input
              v-model="phone"
              type="tel"
              :placeholder="t('external.steps.personalInfo.phonePlaceholder')"
              class="pl-10"
              autocomplete="tel"
              :disabled="phoneDisabled"
            />
          </div>
        </div>

        <!-- Notes - Only show if includeNote is true -->
        <div v-if="includeNote" class="space-y-2">
          <label class="text-sm font-medium leading-none">
            {{ step.config?.contactPreferenceLabel }}
            <span v-if="requireNote" class="text-destructive">*</span>
          </label>
          <Textarea
            v-model="notes"
            :placeholder="t('external.steps.personalInfo.notesPlaceholder')"
            :rows="3"
            :disabled="noteDisabled"
          />
          <p class="text-xs text-muted-foreground">
            {{
              requireNote
                ? t("external.steps.personalInfo.required")
                : t("external.steps.personalInfo.optional")
            }}: {{ t("external.steps.personalInfo.notesHelpText") }}
          </p>
        </div>
      </div>
    </form>
  </div>
</template>

<script setup lang="ts">
import { computed, toRef } from "vue";
import { useI18n } from "vue-i18n";
import { User, Mail, Phone } from "lucide-vue-next";

import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useBookingStore } from "@/stores/booking.store";
import type { FormStep, FormField } from "@/services/forms.service";
import {
  isValidEmail,
  isValidPhone,
  isValidMinLength,
} from "@/utils/validation";
import { useFormConditions } from "@/composables/UseFormConditions.ts";

const { t } = useI18n();

interface Props {
  step: FormStep;
  stepIndex: number;
}

const props = defineProps<Props>();
const bookingStore = useBookingStore();

const formDataRef = toRef(bookingStore, "formData");
const formStepsRef = computed(() => bookingStore.form?.steps || []);
const { isFieldVisible, isFieldRequired, isFieldDisabled } = useFormConditions(
  formDataRef,
  formStepsRef,
);

const phoneField = computed((): FormField => {
  return {
    name: "phone",
    label: "Phone Number",
    type: "text",
    required: props.step.config?.requirePhone ?? true,
    conditions: props.step.config?.phoneConditions,
  } as FormField;
});

const noteField = computed((): FormField => {
  return {
    name: "notes",
    label: "Additional Notes",
    type: "textarea",
    required: props.step.config?.requireNote ?? false,
    conditions: props.step.config?.noteConditions,
  } as FormField;
});

const includePhone = computed(() => {
  const baseInclude = props.step.config?.includePhone ?? true;
  if (!baseInclude) return false;

  const field = phoneField.value;
  if (field.conditions?.visibility && field.conditions.visibility.length > 0) {
    return isFieldVisible(field, props.stepIndex);
  }

  return baseInclude;
});

const includeNote = computed(() => {
  const baseInclude = props.step.config?.includeNote ?? false;
  if (!baseInclude) return false;

  const field = noteField.value;
  if (field.conditions?.visibility && field.conditions.visibility.length > 0) {
    return isFieldVisible(field, props.stepIndex);
  }

  return baseInclude;
});

const requirePhone = computed(() => {
  if (!includePhone.value) return false;

  const field = phoneField.value;
  if (field.conditions?.required && field.conditions.required.length > 0) {
    return isFieldRequired(field, props.stepIndex);
  }

  return props.step.config?.requirePhone ?? true;
});

const requireNote = computed(() => {
  if (!includeNote.value) return false;

  const field = noteField.value;
  if (field.conditions?.required && field.conditions.required.length > 0) {
    return isFieldRequired(field, props.stepIndex);
  }

  return props.step.config?.requireNote ?? false;
});

const phoneDisabled = computed(() => {
  const field = phoneField.value;
  if (field.conditions?.disabled && field.conditions.disabled.length > 0) {
    return isFieldDisabled(field, props.stepIndex);
  }
  return false;
});

const noteDisabled = computed(() => {
  const field = noteField.value;
  if (field.conditions?.disabled && field.conditions.disabled.length > 0) {
    return isFieldDisabled(field, props.stepIndex);
  }
  return false;
});

// Direct store binding with computed getters/setters
const firstName = computed({
  get: () => bookingStore.formData[props.stepIndex]?.firstName || "",
  set: (value: string) =>
    bookingStore.updateField(props.stepIndex, "firstName", value),
});

const lastName = computed({
  get: () => bookingStore.formData[props.stepIndex]?.lastName || "",
  set: (value: string) =>
    bookingStore.updateField(props.stepIndex, "lastName", value),
});

const email = computed({
  get: () => bookingStore.formData[props.stepIndex]?.email || "",
  set: (value: string) =>
    bookingStore.updateField(props.stepIndex, "email", value),
});

const phone = computed({
  get: () => bookingStore.formData[props.stepIndex]?.phone || "",
  set: (value: string) =>
    bookingStore.updateField(props.stepIndex, "phone", value),
});

const notes = computed({
  get: () => bookingStore.formData[props.stepIndex]?.notes || "",
  set: (value: string) =>
    bookingStore.updateField(props.stepIndex, "notes", value),
});

// Validation computed properties
const isValidFirstName = computed(() => firstName.value);
const isValidLastName = computed(() => lastName.value);
const isValidEmailField = computed(() => isValidEmail(email.value));
const isValidPhoneField = computed(() => {
  if (!includePhone.value) return true;
  if (!requirePhone.value && !phone.value) return true;

  if (requirePhone.value) {
    return isValidPhone(phone.value);
  }

  return !phone.value || isValidPhone(phone.value);
});
const isValidNotesField = computed(() => {
  if (!includeNote.value) return true;
  return requireNote.value ? isValidMinLength(notes.value, 1) : true;
});

// Overall step validation
const isValid = computed(() => {
  return (
    isValidFirstName.value &&
    isValidLastName.value &&
    isValidEmailField.value &&
    isValidPhoneField.value &&
    isValidNotesField.value
  );
});

// Expose isValid to parent component
defineExpose({
  isValid,
});
</script>
