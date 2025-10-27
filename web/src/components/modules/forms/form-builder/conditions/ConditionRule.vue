<script setup lang="ts">
import { computed } from "vue";
import { X } from "lucide-vue-next";
import {
  ComparisonOperator,
  ConditionRule,
  FormField,
  FormStep,
} from "@/services/forms.service";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";

interface Props {
  rule: ConditionRule;
  availableSteps: FormStep[];
  currentStepId?: string;
}

const props = defineProps<Props>();
const emit = defineEmits<{
  update: [rule: ConditionRule];
  remove: [];
}>();

// Comparison operator options with labels
const operatorOptions = [
  { value: ComparisonOperator.EQUALS, label: "equals" },
  { value: ComparisonOperator.NOT_EQUALS, label: "does not equal" },
  { value: ComparisonOperator.IS_EMPTY, label: "is empty" },
  { value: ComparisonOperator.IS_NOT_EMPTY, label: "is not empty" },
  { value: ComparisonOperator.IN, label: "is in" },
  { value: ComparisonOperator.NOT_IN, label: "is not in" },
];

// Build field options from all steps
// Use stepTitle:fieldName as unique value to handle duplicate field names across steps
// Using step title instead of ID because step IDs change on every form save
const fieldOptions = computed(() => {
  const options: Array<{
    value: string;
    label: string;
    stepId: string;
    stepTitle: string;
    fieldName: string;
    field: FormField;
  }> = [];

  props.availableSteps.forEach((step) => {
    step.fields?.forEach((field) => {
      const isCurrentStep = step.id === props.currentStepId;
      const label = isCurrentStep
        ? field.label
        : `${step.title} → ${field.label}`;

      options.push({
        value: `${step.title}:${field.name}`, // Unique identifier using step title
        label,
        stepId: step.id,
        stepTitle: step.title,
        fieldName: field.name,
        field,
      });
    });
  });

  return options;
});

// Find the selected field option
// Match based on stepTitle:fieldName format
const selectedFieldOption = computed(() => {
  return fieldOptions.value.find((opt) => {
    if (props.rule.sourceStep) {
      // If rule has sourceStep (step title), match both step title and field
      return (
        opt.fieldName === props.rule.sourceField &&
        opt.stepTitle === props.rule.sourceStep
      );
    }
    // If no sourceStep (current step), match field name and current step
    return (
      opt.fieldName === props.rule.sourceField &&
      opt.stepId === props.currentStepId
    );
  });
});

// Get the current value for the Select component
const selectValue = computed(() => {
  const option = selectedFieldOption.value;
  return option ? option.value : undefined;
});

// Check if operator requires a value input
const requiresValue = computed(() => {
  return ![
    ComparisonOperator.IS_EMPTY,
    ComparisonOperator.IS_NOT_EMPTY,
  ].includes(props.rule.operator);
});

// Check if selected field is a boolean type
const isBooleanField = computed(() => {
  if (!selectedFieldOption.value) return false;
  return ["switch", "checkbox"].includes(selectedFieldOption.value.field.type);
});

function updateSourceField(combinedValue: any) {
  if (!combinedValue || typeof combinedValue !== "string") return;

  // Find the option by the unique combined value (stepTitle:fieldName)
  const fieldOption = fieldOptions.value.find(
    (opt) => opt.value === combinedValue,
  );

  if (fieldOption) {
    const isCurrentStep = fieldOption.stepId === props.currentStepId;
    emit("update", {
      ...props.rule,
      sourceField: fieldOption.fieldName, // Use actual field name, not combined value
      sourceStep: isCurrentStep ? undefined : fieldOption.stepTitle, // Use step title, not ID
    });
  }
}

function updateOperator(operator: any) {
  if (!operator || typeof operator !== "string") return;

  emit("update", {
    ...props.rule,
    operator: operator as ComparisonOperator,
    value: undefined, // Reset value when operator changes
  });
}

function updateValue(value: any) {
  emit("update", {
    ...props.rule,
    value,
  });
}

function updateBooleanValue(checked: boolean) {
  emit("update", {
    ...props.rule,
    value: checked,
  });
}
</script>

<template>
  <div class="flex items-center gap-2 p-3 border rounded-lg bg-muted/20">
    <div class="flex-1 grid grid-cols-1 md:grid-cols-3 gap-2">
      <!-- Source Field Selector -->
      <Select
        :model-value="selectValue"
        @update:model-value="updateSourceField"
      >
        <SelectTrigger>
          <SelectValue placeholder="Select field..." />
        </SelectTrigger>
        <SelectContent>
          <SelectItem
            v-for="option in fieldOptions"
            :key="`${option.stepId}-${option.value}`"
            :value="option.value"
          >
            {{ option.label }}
          </SelectItem>
        </SelectContent>
      </Select>

      <!-- Operator Selector -->
      <Select :model-value="rule.operator" @update:model-value="updateOperator">
        <SelectTrigger>
          <SelectValue placeholder="Select operator..." />
        </SelectTrigger>
        <SelectContent>
          <SelectItem
            v-for="option in operatorOptions"
            :key="option.value"
            :value="option.value"
          >
            {{ option.label }}
          </SelectItem>
        </SelectContent>
      </Select>

      <!-- Value Input (conditional) -->
      <div v-if="requiresValue">
        <Switch
          v-if="isBooleanField"
          :model-value="rule.value || false"
          @update:model-value="updateBooleanValue"
        />
        <Input
          v-else
          :model-value="rule.value || ''"
          placeholder="Value..."
          @update:model-value="updateValue"
        />
      </div>
      <div v-else class="text-sm text-muted-foreground flex items-center px-2">
        (no value needed)
      </div>
    </div>

    <!-- Remove Button -->
    <Button variant="ghost" size="icon" @click="emit('remove')">
      <X class="h-4 w-4" />
    </Button>
  </div>
</template>
