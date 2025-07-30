<template>
  <Card class="border p-6 bg-gray-50 mb-6">
    <div class="flex flex-col sm:flex-row items-start justify-between gap-4">
      <div>
        <h3 class="text-lg font-semibold text-gray-900 mb-1">Add New Step</h3>
        <p class="text-sm text-gray-600">
          Create a custom step or use a template
        </p>
      </div>
      <div class="flex flex-wrap gap-2">
        <ButtonSelect
          :options="dropdownOptions"
          button-text="Add Step"
          :icon="PlusIcon"
          @select="handleSelect"
          @click="handleClick"
        />
      </div>
    </div>
  </Card>
</template>

<script setup lang="ts">
import {
  PlusIcon,
  Clock1Icon,
  PersonStandingIcon,
  Users,
} from "lucide-vue-next";

import { Card, CardContent } from "@/components/ui/card";
import { CommonFormStepName } from "@/services/calendar.service";
import { useFormStore } from "@/stores/form-builder.store.ts";
const formStore = useFormStore();
import { ButtonSelect } from "@/components/ui/button-select";

const dropdownOptions = [
  {
    value: CommonFormStepName.DateTimePicker,
    label: "Date Time Picker",
    icon: Clock1Icon,
  },
  {
    value: CommonFormStepName.PersonalInformation,
    label: "Personal Information",
    icon: PersonStandingIcon,
  },
  {
    value: CommonFormStepName.AttendeeManagement,
    label: "Attendee Management",
    icon: Users,
  },
];

const handleSelect = (value: string) => {
  formStore.addStep(value as CommonFormStepName);
};

const handleClick = () => {
  formStore.addStep();
};
</script>
