<template>
  <div class="space-y-6">
    <header class="text-center space-y-2">
      <div
        class="mx-auto w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mb-2"
      >
        <Users class="w-6 h-6 text-primary" />
      </div>
      <h2 class="text-2xl font-bold tracking-tight">
        {{ step.title || "Manage Attendees" }}
      </h2>
      <p class="text-muted-foreground text-sm">
        {{ step.description || "Add additional attendees to this appointment" }}
      </p>
    </header>

    <div class="space-y-4">
      <div class="space-y-3">
        <div
          v-for="(attendee, index) in allAttendees"
          :key="index"
          class="flex items-center justify-between p-4 border rounded-lg bg-card"
        >
          <div class="flex items-center space-x-3">
            <div
              class="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center"
            >
              <User class="w-5 h-5 text-primary" />
            </div>
            <div>
              <p class="font-medium">
                {{ attendee.firstName }} {{ attendee.lastName }}
              </p>
              <p class="text-sm text-muted-foreground">{{ attendee.email }}</p>
              <p v-if="attendee.phone" class="text-sm text-muted-foreground">
                {{ attendee.phone }}
              </p>
              <span
                v-if="index === 0"
                class="inline-flex items-center rounded-full bg-primary/10 px-2 py-1 text-xs font-medium text-primary"
              >
                Main Contact
              </span>
            </div>
          </div>
          <Button
            v-if="index > 0"
            variant="ghost"
            size="sm"
            type="button"
            @click="removeAttendee(index)"
          >
            <Trash2 class="w-4 h-4" />
          </Button>
        </div>
      </div>

      <div
        v-if="allAttendees.length < MAX_ATTENDEES && !showAddForm"
        class="text-center"
      >
        <Button variant="outline" type="button" @click="showAddForm = true">
          <Plus class="w-4 h-4 mr-2" />
          Add Another Attendee
        </Button>
        <p class="text-sm text-muted-foreground mt-2">
          You can add up to {{ MAX_ATTENDEES }} attendees total
        </p>
      </div>

      <div
        v-if="showAddForm"
        class="border rounded-lg p-4 space-y-4 bg-muted/50"
      >
        <div class="flex items-center justify-between">
          <h3 class="font-medium">Add New Attendee</h3>
          <Button variant="ghost" size="sm" @click="cancelAdd">
            <X class="w-4 h-4" />
          </Button>
        </div>

        <Form
          v-slot="{ meta: addMeta }"
          :validation-schema="addAttendeeSchema"
          :initial-values="newAttendeeInitial"
          @submit="handleAddAttendee"
        >
          <div class="space-y-4">
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField v-slot="{ componentField }" name="firstName">
                <FormItem>
                  <FormLabel
                    >First Name
                    <span class="text-destructive">*</span></FormLabel
                  >
                  <FormControl>
                    <div class="relative">
                      <User
                        class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground"
                      />
                      <Input
                        v-bind="componentField"
                        placeholder="Jane"
                        class="pl-10"
                      />
                    </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              </FormField>

              <FormField v-slot="{ componentField }" name="lastName">
                <FormItem>
                  <FormLabel
                    >Last Name
                    <span class="text-destructive">*</span></FormLabel
                  >
                  <FormControl>
                    <div class="relative">
                      <User
                        class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground"
                      />
                      <Input
                        v-bind="componentField"
                        placeholder="Smith"
                        class="pl-10"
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
                  >Email Address
                  <span class="text-destructive">*</span></FormLabel
                >
                <FormControl>
                  <div class="relative">
                    <Mail
                      class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground"
                    />
                    <Input
                      v-bind="componentField"
                      type="email"
                      placeholder="jane.smith@example.com"
                      class="pl-10"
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
                    placeholder="Enter phone number"
                    @update:model-value="componentField['onUpdate:modelValue']"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            </FormField>

            <div class="flex space-x-2">
              <Button type="submit" :disabled="!addMeta.valid">
                <Plus class="w-4 h-4 mr-2" />
                Add Attendee
              </Button>
              <Button variant="outline" type="button" @click="cancelAdd">
                Cancel
              </Button>
            </div>
          </div>
        </Form>
      </div>

      <div
        v-if="allAttendees.length === 1 && !showAddForm"
        class="text-center py-6 text-muted-foreground"
      >
        <Users class="w-12 h-12 mx-auto mb-2 opacity-50" />
        <p>No additional attendees added yet.</p>
        <p class="text-sm">
          You can add more people to this appointment if needed.
        </p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from "vue";
import { useForm } from "vee-validate";
import { toTypedSchema } from "@vee-validate/zod";
import { z } from "zod";
import { User, Users, Mail, Plus, Trash2, X } from "lucide-vue-next";

import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Form } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { PhoneInput } from "@/components/ui/phone-input";
import { useBookingStore } from "@/stores/booking.store";
import type { Step } from "@/services/forms.service";
import type { Attendee } from "@/services/appointment.service";

interface Props {
  step: Step;
  stepIndex: number;
}

const props = defineProps<Props>();
const bookingStore = useBookingStore();

const MAX_ATTENDEES = 10;
const showAddForm = ref(false);

const stepValidationSchema = toTypedSchema(
  z.object({
    totalAttendees: z.number().min(1, "At least one attendee is required"),
    additionalAttendeesCount: z.number().min(0),
  }),
);

const addAttendeeSchema = toTypedSchema(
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

const newAttendeeInitial = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
};

const getInitialValues = () => {
  const formData = bookingStore.formData.formSubmissionData || {};
  return {
    totalAttendees:
      formData.totalAttendees || bookingStore.formData.attendees.length || 0,
    additionalAttendeesCount: Math.max(
      0,
      formData.additionalAttendeesCount !== undefined
        ? formData.additionalAttendeesCount
        : bookingStore.formData.attendees.length - 1,
    ),
  };
};

const { values, setValues, resetForm } = useForm({
  validationSchema: stepValidationSchema,
  initialValues: getInitialValues(),
});

const allAttendees = computed(() => bookingStore.formData.attendees);

const isStepValid = computed(() => {
  return (
    allAttendees.value.length > 0 &&
    allAttendees.value.every(
      (attendee) => attendee.firstName && attendee.lastName && attendee.email,
    )
  );
});

const updateStepFormData = () => {
  const stepData = {
    totalAttendees: allAttendees.value.length,
    additionalAttendeesCount: Math.max(0, allAttendees.value.length - 1),
  };
  setValues(stepData);
};

watch(
  values,
  (newValues) => {
    bookingStore.updateStepData(props.stepIndex, newValues);
  },
  { deep: true },
);

watch(
  isStepValid,
  (isValid) => {
    bookingStore.updateStepValidation(props.stepIndex, isValid);
  },
  { immediate: true },
);

watch(
  () => bookingStore.formData.formSubmissionData,
  (newStoreData) => {
    if (newStoreData && Object.keys(newStoreData).length > 0) {
      const attendeeData = {
        totalAttendees: newStoreData.totalAttendees,
        additionalAttendeesCount: newStoreData.additionalAttendeesCount,
      };
      if (Object.values(attendeeData).some((v) => v !== undefined)) {
        setValues(attendeeData);
      }
    } else {
      resetForm({
        values: getInitialValues(),
      });
    }
  },
  { deep: true },
);

watch(
  allAttendees,
  () => {
    updateStepFormData();
  },
  { deep: true },
);

const handleAddAttendee = (values: any) => {
  const newAttendee: Attendee = {
    firstName: values.firstName.trim(),
    lastName: values.lastName.trim(),
    email: values.email.trim().toLowerCase(),
    phone: values.phone?.trim() || undefined,
    role: "attendee",
    notifyByEmail: true,
  };

  const currentAttendees = [...allAttendees.value];
  currentAttendees.push(newAttendee);
  bookingStore.setAttendees(currentAttendees);

  showAddForm.value = false;
};

const removeAttendee = (index: number) => {
  if (index === 0) return;

  const currentAttendees = [...allAttendees.value];
  currentAttendees.splice(index, 1);
  bookingStore.setAttendees(currentAttendees);
};

const cancelAdd = () => {
  showAddForm.value = false;
};
</script>
