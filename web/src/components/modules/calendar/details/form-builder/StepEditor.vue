<template>
  <Card>
    <CardHeader>
      <div class="flex justify-between">
        <div class="flex items-center space-x-3">
          <div class="drag-handle cursor-grab">
            <GripVertical class="w-5 h-5" />
          </div>
          <div
            class="flex items-center justify-center w-8 h-8 bg-blue-100 rounded-full"
          >
            <component :is="stepIcon" class="w-4 h-4 text-blue-600" />
          </div>

          <div>
            <Input
              v-if="!isCommonStep"
              v-model="localStep.stepName"
              placeholder="Step name"
              @blur="updateStep"
            />

            <h3 v-else class="text-lg font-medium text-gray-900">
              {{ getStepDisplayName(localStep.stepName) }}
            </h3>
          </div>
        </div>

        <div class="flex space-x-2">
          <Button
            variant="ghost"
            size="sm"
            :disabled="isFirst"
            class="h-8 w-8 p-0"
            @click="$emit('moveStep', stepIndex, 'up')"
          >
            <ArrowUp class="w-4 h-4" />
          </Button>

          <Button
            variant="ghost"
            size="sm"
            :disabled="isLast"
            class="h-8 w-8 p-0"
            @click="$emit('moveStep', stepIndex, 'down')"
          >
            <ArrowDown class="w-4 h-4" />
          </Button>

          <DropdownMenu>
            <DropdownMenuTrigger as-child>
              <Button variant="ghost" size="sm" class="h-8 w-8 p-0">
                <MoreHorizontal class="w-4 h-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem @click="$emit('duplicateStep', stepIndex)">
                <Copy class="w-4 h-4 mr-2" />
                Duplicate Step
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                class="text-red-600"
                @click="$emit('removeStep', stepIndex)"
              >
                <Trash2 class="w-4 h-4 mr-2" />
                Delete Step
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </CardHeader>

    <CardContent>
      <div v-if="localStep.fields.length > 0" class="space-y-4">
        <draggable
          v-model="localStep.fields"
          item-key="id"
          handle=".field-drag-handle"
          animation="200"
          class="gap-4 flex flex-col"
          @end="onFieldDragEnd"
        >
          <template #item="{ element: field, index: fieldIndex }">
            <div :key="field.id || fieldIndex">
              <FieldEditor
                :field="field"
                :field-index="fieldIndex"
                :is-common-step="isCommonStep"
                @update-field="
                  (updatedField) => updateField(fieldIndex, updatedField)
                "
                @remove-field="() => removeField(fieldIndex)"
              >
              </FieldEditor>
            </div>
          </template>
        </draggable>
      </div>

      <div
        v-else
        class="text-center py-8 border-2 border-dashed border-gray-300 rounded-lg"
      >
        <FileText class="w-8 h-8 text-gray-400 mx-auto mb-3" />
        <p class="text-gray-600 mb-3">No fields added yet</p>
        <Button v-if="!isCommonStep" size="sm" @click="addField">
          <Plus class="w-4 h-4 mr-2" />
          Add First Field
        </Button>
      </div>

      <div
        v-if="localStep.fields.length > 0 && !isCommonStep"
        class="mt-6 pt-4 border-t"
      >
        <Button variant="outline" size="sm" @click="addField">
          <Plus class="w-4 h-4 mr-2" />
          Add Field
        </Button>
      </div>
    </CardContent>
  </Card>
</template>

<script setup lang="ts">
import draggable from "vuedraggable";
import { computed, ref, watch } from "vue";
import {
  ArrowDown,
  ArrowUp,
  Calendar,
  Copy,
  FileText,
  GripVertical,
  MoreHorizontal,
  Plus,
  Settings,
  Trash2,
  User,
} from "lucide-vue-next";

import FieldEditor from "./FieldEditor.vue";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  CommonFormStepName,
  CalendarFormField,
  FormFieldType,
  FormStep,
} from "@/services/calendar.service";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

interface Props {
  step: FormStep;
  stepIndex: number;
  isFirst: boolean;
  isLast: boolean;
  isCommonStep: boolean;
}

const props = defineProps<Props>();

const emit = defineEmits<{
  updateStep: [index: number, step: FormStep];
  removeStep: [index: number];
  moveStep: [index: number, direction: "up" | "down"];
  duplicateStep: [index: number];
}>();
const onFieldDragEnd = () => {
  emit("updateStep", props.stepIndex, { ...localStep.value });
};

const localStep = ref<FormStep>({ ...props.step });

watch(
  () => props.step,
  (newStep) => {
    localStep.value = { ...newStep };
    console.log(localStep.value);
  },
  { deep: true },
);

const stepIcon = computed(() => {
  if (props.isCommonStep) {
    switch (localStep.value.stepName) {
      case CommonFormStepName.PersonalInformation:
        return User;
      case CommonFormStepName.DateTimePicker:
        return Calendar;
      default:
        return FileText;
    }
  }
  return Settings;
});

const getStepDisplayName = (stepName: string | CommonFormStepName) => {
  switch (stepName) {
    case CommonFormStepName.PersonalInformation:
      return "Personal Information";
    case CommonFormStepName.DateTimePicker:
      return "Date & Time Picker";
    default:
      return stepName;
  }
};

const updateStep = () => {
  emit("updateStep", props.stepIndex, { ...localStep.value });
};

const addField = () => {
  const newField: CalendarFormField = {
    name: "",
    label: "",
    type: FormFieldType.TEXT,
    settings: {},
    validation: {},
  };

  localStep.value.fields.push(newField);
  updateStep();
};

const updateField = (fieldIndex: number, updatedField: CalendarFormField) => {
  if (fieldIndex >= 0 && fieldIndex < localStep.value.fields.length) {
    localStep.value.fields[fieldIndex] = { ...updatedField };
    updateStep();
  }
};

const removeField = (fieldIndex: number) => {
  if (fieldIndex >= 0 && fieldIndex < localStep.value.fields.length) {
    localStep.value.fields.splice(fieldIndex, 1);
    updateStep();
  }
};
</script>
