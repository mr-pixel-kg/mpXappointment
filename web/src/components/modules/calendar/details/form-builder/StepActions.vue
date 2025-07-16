<template>
  <Card class="border">
    <CardContent>
      <div class="flex flex-col sm:flex-row items-start justify-between gap-4">
        <div>
          <h3 class="text-lg font-medium text-gray-900 mb-1">Add New Step</h3>
          <p class="text-sm text-gray-600">
            Create a custom step or use a predefined template
          </p>
        </div>

        <div
          class="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full sm:w-auto"
        >
          <div class="flex items-center gap-2">
            <Select
              v-model="selectedCommonStep"
              :disabled="commonStepOptions.length === 0"
              class="min-w-[200px]"
            >
              <SelectTrigger>
                <SelectValue
                  :placeholder="
                    commonStepOptions.length === 0
                      ? 'No common steps available'
                      : 'Select common step'
                  "
                />
              </SelectTrigger>
              <SelectContent>
                <SelectItem
                  v-for="option in commonStepOptions"
                  :key="option.value"
                  :value="option.value"
                >
                  <div class="flex items-center">
                    <component
                      :is="getStepIcon(option.value)"
                      class="w-4 h-4 mr-2 text-blue-600"
                    />
                    {{ option.label }}
                  </div>
                </SelectItem>
              </SelectContent>
            </Select>

            <Button
              :disabled="!selectedCommonStep || commonStepOptions.length === 0"
              variant="outline"
              class="whitespace-nowrap"
              @click="handleAddCommonStep"
            >
              <Plus class="w-4 h-4 mr-2" />
              Add Common Step
            </Button>
          </div>

          <div class="flex items-center">
            <Button class="whitespace-nowrap" @click="$emit('addCustomStep')">
              <Settings class="w-4 h-4 mr-2" />
              Add Custom Step
            </Button>
          </div>
        </div>
      </div>

      <div
        v-if="commonStepOptions.length === 0"
        class="mt-4 p-3 bg-amber-50 rounded-lg border border-amber-200"
      >
        <div class="flex items-center">
          <AlertCircle class="w-4 h-4 text-amber-600 mr-2" />
          <p class="text-sm text-amber-800">
            All common steps have been added. You can create custom steps
            instead.
          </p>
        </div>
      </div>

      <div v-else-if="commonStepOptions.length > 0" class="mt-4">
        <h4 class="text-sm font-medium text-gray-700 mb-2">
          Available Common Steps:
        </h4>
        <div class="flex flex-wrap gap-2">
          <div
            v-for="option in commonStepOptions"
            :key="option.value"
            class="flex items-center px-3 py-1 bg-blue-50 text-blue-700 rounded-full text-sm border border-blue-200"
          >
            <component :is="getStepIcon(option.value)" class="w-3 h-3 mr-1.5" />
            {{ option.label }}
          </div>
        </div>
      </div>
    </CardContent>
  </Card>
</template>

<script setup lang="ts">
import { computed } from "vue";
import {
  Plus,
  Settings,
  AlertCircle,
  User,
  Calendar,
  FileText,
} from "lucide-vue-next";

import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CommonFormStepName } from "@/services/calendar.service";
import { Card, CardContent } from "@/components/ui/card";

interface CommonStepOption {
  label: string;
  value: string;
}

interface Props {
  selectedCommonStep?: string;
  commonStepOptions: CommonStepOption[];
}

const props = defineProps<Props>();

const emit = defineEmits<{
  "update:selectedCommonStep": [value: string | undefined];
  addCommonStep: [];
  addCustomStep: [];
}>();

const selectedCommonStep = computed({
  get: () => props.selectedCommonStep,
  set: (value) => emit("update:selectedCommonStep", value),
});

const handleAddCommonStep = () => {
  emit("addCommonStep");
};

const getStepIcon = (stepValue: string) => {
  switch (stepValue) {
    case CommonFormStepName.PersonalInformation:
      return User;
    case CommonFormStepName.DateTimePicker:
      return Calendar;
    default:
      return FileText;
  }
};
</script>
