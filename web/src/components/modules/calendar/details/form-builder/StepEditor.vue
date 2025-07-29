<template>
  <Card>
    <CardHeader>
      <div class="flex justify-between items-start">
        <div class="flex items-center space-x-3">
          <div class="drag-handle cursor-grab">
            <GripVertical class="w-5 h-5 text-gray-400" />
          </div>

          <div
            class="flex items-center justify-center w-8 h-8 bg-blue-100 rounded-full"
          >
            <component :is="stepIcon" class="w-4 h-4 text-blue-600" />
          </div>

          <div class="flex-grow">
            <Input
              v-if="!isCommonStep"
              :model-value="step.stepName"
              placeholder="Step name"
              class="font-medium"
              @update:model-value="
                (value: any) => updateStepName(stepIndex, value)
              "
            />
            <h3 v-else class="text-lg font-medium text-gray-900">
              {{ getStepDisplayName() }}
            </h3>

            <Input
              v-if="step.title !== undefined"
              :model-value="step.title"
              placeholder="Step title (optional)"
              class="mt-2 text-sm"
              @update:model-value="
                (value: any) => updateStepTitle(stepIndex, value)
              "
            />
          </div>
        </div>

        <div class="flex space-x-2">
          <Button
            variant="ghost"
            size="sm"
            :disabled="stepIndex === 0"
            @click="moveStep(stepIndex, stepIndex - 1)"
          >
            <ArrowUp class="w-4 h-4" />
          </Button>

          <Button
            variant="ghost"
            size="sm"
            :disabled="stepIndex === steps.length - 1"
            @click="moveStep(stepIndex, stepIndex + 1)"
          >
            <ArrowDown class="w-4 h-4" />
          </Button>

          <DropdownMenu>
            <DropdownMenuTrigger as-child>
              <Button variant="ghost" size="sm">
                <MoreHorizontal class="w-4 h-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem @click="removeStep(stepIndex)">
                <Trash2 class="w-4 h-4 mr-2" />
                Delete Step
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </CardHeader>

    <CardContent>
      <div v-if="step.description !== undefined" class="mb-4">
        <Textarea
          :model-value="step.description"
          placeholder="Step description (optional)"
          class="text-sm"
          rows="2"
          @update:model-value="
            (value: any) => updateStepDescription(stepIndex, value)
          "
        />
      </div>

      <div v-if="step.fields.length > 0" class="space-y-4">
        <draggable
          v-model="stepFields"
          handle=".field-drag-handle"
          class="space-y-4"
          :disabled="isCommonStep"
          item-key=""
        >
          <template #item="{ index }">
            <FieldEditor
              :key="`field-${index}`"
              :step-index="stepIndex"
              :field-index="index"
            />
          </template>
        </draggable>
      </div>

      <div
        v-else
        class="text-center py-8 border-2 border-dashed border-gray-300 rounded-lg"
      >
        <FileText class="w-8 h-8 text-gray-400 mx-auto mb-3" />
        <p class="text-gray-600 mb-3">No fields added yet</p>
        <Button v-if="!isCommonStep" size="sm" @click="addField(stepIndex)">
          <Plus class="w-4 h-4 mr-2" />
          Add First Field
        </Button>
      </div>

      <div
        v-if="step.fields.length > 0 && !isCommonStep"
        class="mt-4 pt-4 border-t"
      >
        <Button variant="outline" size="sm" @click="addField(stepIndex)">
          <Plus class="w-4 h-4 mr-2" />
          Add Field
        </Button>
      </div>
    </CardContent>
  </Card>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { storeToRefs } from "pinia";
import draggable from "vuedraggable";
import {
  ArrowUp,
  ArrowDown,
  MoreHorizontal,
  Trash2,
  GripVertical,
  FileText,
  Plus,
  User,
  Calendar,
  Settings,
} from "lucide-vue-next";

import FieldEditor from "./FieldEditor.vue";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardHeader, CardContent } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useFormStore } from "@/stores/form-builder.store.ts";
import { CommonFormStepName } from "@/services/calendar.service";

const props = defineProps<{ stepIndex: number }>();

const formStore = useFormStore();
const { steps } = storeToRefs(formStore);
const {
  removeStep,
  moveStep,
  addField,
  updateStepName,
  updateStepTitle,
  updateStepDescription,
  updateStep,
} = formStore;

const step = computed(() => steps.value[props.stepIndex]);
const stepFields = computed({
  get: () => step.value.fields,
  set: (newFields) => {
    updateStep(props.stepIndex, { ...step.value, fields: newFields });
  },
});
const isCommonStep = computed(
  () =>
    step.value.stepName === CommonFormStepName.PersonalInformation ||
    step.value.stepName === CommonFormStepName.DateTimePicker,
);

const stepIcon = computed(() => {
  if (step.value.stepName === CommonFormStepName.PersonalInformation)
    return User;
  if (step.value.stepName === CommonFormStepName.DateTimePicker)
    return Calendar;
  return Settings;
});

function getStepDisplayName() {
  if (step.value.stepName === CommonFormStepName.PersonalInformation)
    return "Personal Information";
  if (step.value.stepName === CommonFormStepName.DateTimePicker)
    return "Date & Time Picker";
  return step.value.stepName;
}
</script>
