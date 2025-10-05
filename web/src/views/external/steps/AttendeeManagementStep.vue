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

      <div class="border-t pt-4">
        <Button
          variant="outline"
          class="w-full"
          type="button"
          @click="showAddForm = !showAddForm"
        >
          <Plus class="w-4 h-4 mr-2" />
          Add Another Attendee
        </Button>
      </div>

      <div v-if="showAddForm" class="border rounded-lg p-4 space-y-4">
        <h3 class="font-medium">Add New Attendee</h3>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div class="space-y-2">
            <label class="text-sm font-medium leading-none">
              First Name <span class="text-destructive">*</span>
            </label>
            <Input
              v-model="newAttendee.firstName"
              placeholder="John"
              autocomplete="given-name"
            />
          </div>

          <div class="space-y-2">
            <label class="text-sm font-medium leading-none">
              Last Name <span class="text-destructive">*</span>
            </label>
            <Input
              v-model="newAttendee.lastName"
              placeholder="Doe"
              autocomplete="family-name"
            />
          </div>
        </div>

        <div class="space-y-2">
          <label class="text-sm font-medium leading-none">
            Email Address <span class="text-destructive">*</span>
          </label>
          <Input
            v-model="newAttendee.email"
            type="email"
            placeholder="john.doe@example.com"
            autocomplete="email"
          />
        </div>

        <div class="space-y-2">
          <label class="text-sm font-medium leading-none">Phone Number</label>
          <Input
            v-model="newAttendee.phone"
            type="tel"
            placeholder="+1 (555) 123-4567"
            autocomplete="tel"
          />
        </div>

        <div class="flex gap-2">
          <Button
            type="button"
            :disabled="!canAddAttendee"
            @click="addAttendee"
          >
            Add Attendee
          </Button>
          <Button variant="outline" type="button" @click="cancelAdd">
            Cancel
          </Button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from "vue";
import { Users, User, Plus, Trash2 } from "lucide-vue-next";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useBookingStore } from "@/stores/booking.store";
import type { FormStep } from "@/services/forms.service";

interface Attendee {
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
}

interface Props {
  step: FormStep;
  stepIndex: number;
}

const props = defineProps<Props>();
const bookingStore = useBookingStore();

const showAddForm = ref(false);
const newAttendee = ref<Attendee>({
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
});

const stepKey = computed(() => `step-${props.stepIndex + 1}`);
const stepData = computed(
  () => (bookingStore.formData as any)[stepKey.value] || {},
);

// Get the primary attendee from the contact info step
const primaryAttendee = computed(() => {
  // Look for contact info in previous steps
  const contactStepKey = "step-2"; // Assuming contact info is step 2
  const contactData = (bookingStore.formData as any)[contactStepKey] || {};

  return {
    firstName: contactData.firstName || "Main",
    lastName: contactData.lastName || "Contact",
    email: contactData.email || "",
    phone: contactData.phone || "",
  };
});

const additionalAttendees = computed(() => {
  return stepData.value.attendees || [];
});

const allAttendees = computed(() => {
  return [primaryAttendee.value, ...additionalAttendees.value];
});

const canAddAttendee = computed(() => {
  return (
    newAttendee.value.firstName.trim() &&
    newAttendee.value.lastName.trim() &&
    newAttendee.value.email.trim()
  );
});

const addAttendee = () => {
  if (!canAddAttendee.value) return;

  const attendees = [...additionalAttendees.value];
  attendees.push({ ...newAttendee.value });

  const updatedData = { ...stepData.value, attendees };
  bookingStore.setFormData(stepKey.value, updatedData);

  // Reset form
  newAttendee.value = {
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
  };
  showAddForm.value = false;
};

const removeAttendee = (index: number) => {
  if (index === 0) return; // Can't remove primary attendee

  const attendees = [...additionalAttendees.value];
  attendees.splice(index - 1, 1); // Subtract 1 because primary attendee is at index 0

  const updatedData = { ...stepData.value, attendees };
  bookingStore.setFormData(stepKey.value, updatedData);
};

const cancelAdd = () => {
  newAttendee.value = {
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
  };
  showAddForm.value = false;
};
</script>
