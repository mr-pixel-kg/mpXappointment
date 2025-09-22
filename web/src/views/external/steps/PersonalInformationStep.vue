<template>
  <div class="space-y-6">
    <header class="text-center space-y-2">
      <div
        class="mx-auto w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mb-2"
      >
        <User class="w-6 h-6 text-primary" />
      </div>
      <h2 class="text-2xl font-bold tracking-tight">
        {{ step.config?.title || "Contact Information" }}
      </h2>
      <p class="text-muted-foreground text-sm">
        {{
          step.config?.description ||
          "Please provide your contact details to continue"
        }}
      </p>
    </header>

    <form @submit.prevent>
      <div class="space-y-4">
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <!-- First Name -->
          <div class="space-y-2">
            <label class="text-sm font-medium leading-none">
              First Name <span class="text-destructive">*</span>
            </label>
            <div class="relative">
              <User
                class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground"
              />
              <Input
                v-model="firstName"
                placeholder="John"
                class="pl-10"
                autocomplete="given-name"
              />
            </div>
          </div>

          <!-- Last Name -->
          <div class="space-y-2">
            <label class="text-sm font-medium leading-none">
              Last Name <span class="text-destructive">*</span>
            </label>
            <div class="relative">
              <User
                class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground"
              />
              <Input
                v-model="lastName"
                placeholder="Doe"
                class="pl-10"
                autocomplete="family-name"
              />
            </div>
          </div>
        </div>

        <!-- Email -->
        <div class="space-y-2">
          <label class="text-sm font-medium leading-none">
            Email Address <span class="text-destructive">*</span>
          </label>
          <div class="relative">
            <Mail
              class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground"
            />
            <Input
              v-model="email"
              type="email"
              placeholder="john.doe@example.com"
              class="pl-10"
              autocomplete="email"
            />
          </div>
        </div>

        <!-- Phone - Only show if includePhone is true -->
        <div v-if="includePhone" class="space-y-2">
          <label class="text-sm font-medium leading-none">
            Phone Number
            <span v-if="requirePhone" class="text-destructive">*</span>
          </label>
          <div class="relative">
            <Phone
              class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground"
            />
            <Input
              v-model="phone"
              type="tel"
              placeholder="+1 (555) 123-4567"
              class="pl-10"
              autocomplete="tel"
            />
          </div>
        </div>

        <!-- Notes - Only show if includeNote is true -->
        <div v-if="includeNote" class="space-y-2">
          <label class="text-sm font-medium leading-none">
            Contact Preferences
            <span v-if="requireNote" class="text-destructive">*</span>
          </label>
          <Textarea
            v-model="notes"
            placeholder="Any additional information or special requests..."
            :rows="3"
          />
          <p class="text-xs text-muted-foreground">
            {{ requireNote ? "Required" : "Optional" }}: Share any specific
            requirements or preferences for your appointment.
          </p>
        </div>
      </div>
    </form>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { User, Mail, Phone } from "lucide-vue-next";

import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useBookingStore } from "@/stores/booking.store";
import type { FormStep } from "@/services/forms.service";
import {
  isValidEmail,
  isValidPhone,
  isValidMinLength,
} from "@/utils/validation";

interface Props {
  step: FormStep;
  stepIndex: number;
}

const props = defineProps<Props>();
const bookingStore = useBookingStore();

// Config computed properties
const includePhone = computed(() => props.step.config?.includePhone ?? true);
const requirePhone = computed(() => props.step.config?.requirePhone ?? true);
const includeNote = computed(() => props.step.config?.includeNote ?? false);
const requireNote = computed(() => props.step.config?.requireNote ?? false);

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
  return requirePhone.value
    ? isValidPhone(phone.value)
    : !phone.value || isValidPhone(phone.value);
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
