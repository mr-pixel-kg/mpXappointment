<template>
  <div class="space-y-6">
    <header class="text-center space-y-2">
      <div
        class="mx-auto w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mb-2"
      >
        <User class="w-6 h-6 text-primary" />
      </div>
      <h2 class="text-2xl font-bold tracking-tight">
        {{ step.title || "Personal Information" }}
      </h2>
      <p class="text-muted-foreground text-sm">
        {{
          step.description || "Please provide your contact details to continue"
        }}
      </p>
    </header>

    <form>
      <div class="space-y-4">
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField v-slot="{ componentField }" name="firstName">
            <FormItem>
              <FormLabel
                >First Name <span class="text-destructive">*</span></FormLabel
              >
              <FormControl>
                <div class="relative">
                  <User
                    class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground"
                  />
                  <Input
                    v-bind="componentField"
                    placeholder="John"
                    class="pl-10"
                    autocomplete="given-name"
                  />
                </div>
              </FormControl>
              <FormMessage />
            </FormItem>
          </FormField>

          <FormField v-slot="{ componentField }" name="lastName">
            <FormItem>
              <FormLabel
                >Last Name <span class="text-destructive">*</span></FormLabel
              >
              <FormControl>
                <div class="relative">
                  <User
                    class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground"
                  />
                  <Input
                    v-bind="componentField"
                    placeholder="Doe"
                    class="pl-10"
                    autocomplete="family-name"
                  />
                </div>
              </FormControl>
              <FormMessage />
            </FormItem>
          </FormField>
        </div>

        <FormField v-slot="{ componentField }" name="email">
          <FormItem>
            <FormLabel
              >Email Address <span class="text-destructive">*</span></FormLabel
            >
            <FormControl>
              <div class="relative">
                <Mail
                  class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground"
                />
                <Input
                  v-bind="componentField"
                  type="email"
                  placeholder="john.doe@example.com"
                  class="pl-10"
                  autocomplete="email"
                />
              </div>
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="phone">
          <FormItem>
            <FormLabel>Phone Number</FormLabel>
            <FormControl>
              <PhoneInput
                :model-value="componentField.modelValue || ''"
                country-locale="en-US"
                placeholder="Enter your phone number"
                @update:model-value="componentField['onUpdate:modelValue']"
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>
      </div>

      <button type="submit" class="hidden" />
    </form>
  </div>
</template>

<script setup lang="ts">
import { watch } from "vue";
import { useForm } from "vee-validate";
import { User, Mail } from "lucide-vue-next";
import { toTypedSchema } from "@vee-validate/zod";
import { z } from "zod";

import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { PhoneInput } from "@/components/ui/phone-input";
import { useBookingStore } from "@/stores/booking.store";
import type { Step } from "@/services/forms.service";

interface Props {
  step: Step;
  stepIndex: number;
}

const props = defineProps<Props>();
const bookingStore = useBookingStore();

const validationSchema = toTypedSchema(
  z.object({
    firstName: z
      .string()
      .min(1, "First name is required")
      .max(50, "First name is too long"),
    lastName: z
      .string()
      .min(1, "Last name is required")
      .max(50, "Last name is too long"),
    email: z.string().min(1, "Email is required").email("Invalid email format"),
    phone: z.string().optional(),
  }),
);

const getInitialValues = () => {
  const formData = bookingStore.formData.formSubmissionData || {};
  return {
    firstName: formData.firstName || "",
    lastName: formData.lastName || "",
    email: formData.email || "",
    phone: formData.phone || "",
  };
};

const { values, meta, setValues, resetForm } = useForm({
  validationSchema,
  initialValues: getInitialValues(),
});

watch(
  values,
  (newValues) => {
    bookingStore.updateFormData(newValues);

    if (newValues.firstName && newValues.lastName && newValues.email) {
      const mainContact = {
        firstName: newValues.firstName.trim(),
        lastName: newValues.lastName.trim(),
        email: newValues.email.trim().toLowerCase(),
        phone: newValues.phone?.trim() || undefined,
        role: "attendee" as const,
        notifyByEmail: true,
      };

      const currentAttendees = [...bookingStore.formData.attendees];
      if (currentAttendees.length === 0) {
        currentAttendees.push(mainContact);
      } else {
        currentAttendees[0] = mainContact;
      }
      bookingStore.setAttendees(currentAttendees);
    }
  },
  { deep: true },
);

watch(
  () => meta.value.valid,
  (isValid) => {
    bookingStore.updateStepValidation(props.stepIndex, isValid);
  },
  { immediate: true },
);

watch(
  () => bookingStore.formData.formSubmissionData,
  (newStoreData) => {
    if (newStoreData) {
      const personalData = {
        firstName: newStoreData.firstName || "",
        lastName: newStoreData.lastName || "",
        email: newStoreData.email || "",
        phone: newStoreData.phone || "",
      };
      setValues(personalData);
    } else {
      resetForm({
        values: {
          firstName: "",
          lastName: "",
          email: "",
          phone: "",
        },
      });
    }
  },
  { deep: true },
);
</script>
