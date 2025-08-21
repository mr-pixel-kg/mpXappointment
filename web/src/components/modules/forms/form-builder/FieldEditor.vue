<script setup lang="ts">
import { computed, ref } from "vue";
import { storeToRefs } from "pinia";
import { GripVertical, Trash2, Type, ChevronRight } from "lucide-vue-next";

import ValueSourceEditor from "./ValueSourceEditor.vue";

import { useFormBuilderStore } from "@/stores/form-builder.store";
import { FieldType, Field, ValueSource } from "@/services/forms.service";
import formsService from "@/services/forms.service";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Badge } from "@/components/ui/badge";

const props = defineProps<{
  stepIndex: number;
  fieldIndex: number;
  isSelected?: boolean;
}>();

const emit = defineEmits<{
  select: [];
  delete: [];
}>();

const formBuilderStore = useFormBuilderStore();
const { formDefinition } = storeToRefs(formBuilderStore);
const { updateField, removeField } = formBuilderStore;

const showValueSource = ref(false);

const field = computed(() => {
  if (!formDefinition.value?.steps[props.stepIndex]?.fields[props.fieldIndex]) {
    return null;
  }
  return formDefinition.value.steps[props.stepIndex].fields[props.fieldIndex];
});

const fieldTypeOptions = computed(() => {
  return Object.values(FieldType).map((type) => ({
    value: type,
    label: formsService.getFieldTypeLabel(type),
  }));
});

const supportsValueSource = computed(() => {
  return (
    field.value &&
    [FieldType.DROPDOWN, FieldType.RADIO].includes(field.value.type)
  );
});

const hasValueSource = computed(() => {
  return field.value?.valueSource;
});

function updateFieldProperty<K extends keyof Field>(key: K, value: Field[K]) {
  if (!field.value) return;

  const updates: Partial<Field> = { [key]: value };
  updateField(props.stepIndex, props.fieldIndex, updates);
}

function updateFieldType(newType: FieldType) {
  if (!field.value) return;

  const updates: Partial<Field> = {
    type: newType,
  };

  if (![FieldType.DROPDOWN, FieldType.RADIO].includes(newType)) {
    updates.valueSource = undefined;
  }

  updateField(props.stepIndex, props.fieldIndex, updates);
}

function isRequired() {
  if (!field.value) return false;
  return field.value.required === true;
}

function setRequired(required: boolean) {
  if (!field.value || !formDefinition.value) return;

  formDefinition.value.steps[props.stepIndex].fields[
    props.fieldIndex
  ].required = required;
}

function handleSelect() {
  emit("select");
}

function handleDelete() {
  removeField(props.stepIndex, props.fieldIndex);
  emit("delete");
}

function updateValueSource(valueSource: ValueSource) {
  updateFieldProperty("valueSource", valueSource);
}
</script>

<template>
  <Card
    class="field-editor transition-all duration-200"
    :class="{
      'ring-2 ring-blue-500 shadow-lg': isSelected,
      'hover:shadow-md': !isSelected,
    }"
  >
    <CardHeader class="pb-4">
      <div class="flex items-start justify-between">
        <div class="flex items-center gap-3">
          <div class="drag-handle cursor-grab hover:cursor-grabbing">
            <GripVertical class="w-5 h-5 text-gray-400" />
          </div>

          <div class="flex-1" @click="handleSelect">
            <CardTitle class="text-base font-medium cursor-pointer">
              {{ field?.label || "Untitled Field" }}
            </CardTitle>
            <p class="text-sm text-gray-500 font-mono">
              {{ field?.fieldId || "field_id" }}
            </p>
          </div>
        </div>

        <div class="flex items-center gap-2">
          <Badge variant="outline" class="text-xs">
            {{ formsService.getFieldTypeLabel(field?.type || FieldType.TEXT) }}
          </Badge>

          <Badge v-if="isRequired()" variant="secondary" class="text-xs">
            Required
          </Badge>

          <Button variant="ghost" size="sm" @click="handleDelete">
            <Trash2 class="w-4 h-4" />
          </Button>
        </div>
      </div>
    </CardHeader>

    <CardContent class="space-y-6">
      <!-- Basic Properties -->
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div class="space-y-2">
          <Label for="field-id">Field ID</Label>
          <Input
            id="field-id"
            :model-value="field?.fieldId || ''"
            placeholder="field_name"
            class="font-mono text-sm"
            @update:model-value="
              (value) => updateFieldProperty('fieldId', String(value))
            "
          />
        </div>

        <div class="space-y-2">
          <Label for="field-label">Label</Label>
          <Input
            id="field-label"
            :model-value="field?.label || ''"
            placeholder="Display Label"
            @update:model-value="
              (value) => updateFieldProperty('label', String(value))
            "
          />
        </div>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div class="space-y-2">
          <Label for="field-type">Field Type</Label>
          <Select
            :model-value="field?.type || FieldType.TEXT"
            @update:model-value="
              (value) => updateFieldType(String(value) as FieldType)
            "
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem
                v-for="option in fieldTypeOptions"
                :key="option.value"
                :value="option.value"
              >
                {{ option.label }}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div class="space-y-2">
          <Label class="flex items-center justify-between">
            Required Field
            <Switch @update:model-value="(value) => setRequired(value)" />
          </Label>
          <p class="text-xs text-gray-500">
            Users must fill this field to proceed
          </p>
        </div>
      </div>

      <!-- Field Properties -->
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div class="space-y-2">
          <Label for="field-placeholder">Placeholder</Label>
          <Input
            id="field-placeholder"
            :model-value="field?.placeholder || ''"
            placeholder="Enter placeholder text"
            @update:model-value="
              (value) => updateFieldProperty('placeholder', String(value))
            "
          />
        </div>

        <div class="space-y-2">
          <Label for="field-tooltip">Tooltip</Label>
          <Input
            id="field-tooltip"
            :model-value="field?.tooltip || ''"
            placeholder="Help text for users"
            @update:model-value="
              (value) => updateFieldProperty('tooltip', String(value))
            "
          />
        </div>
      </div>

      <div class="space-y-2">
        <Label for="field-aria-label">Accessibility Label</Label>
        <Input
          id="field-aria-label"
          :model-value="field?.ariaLabel || ''"
          placeholder="Screen reader description"
          @update:model-value="
            (value) => updateFieldProperty('ariaLabel', String(value))
          "
        />
        <p class="text-xs text-gray-500">
          Helps screen readers understand this field's purpose
        </p>
      </div>

      <!-- Value Source (for dropdown/radio fields) -->
      <Collapsible v-if="supportsValueSource" v-model:open="showValueSource">
        <CollapsibleTrigger as-child>
          <Button variant="outline" class="w-full justify-between" size="sm">
            <div class="flex items-center gap-2">
              <Type class="w-4 h-4" />
              Value Source
              <Badge v-if="hasValueSource" variant="secondary" class="text-xs">
                Configured
              </Badge>
            </div>
            <ChevronRight
              class="w-4 h-4 transition-transform duration-200"
              :class="{ 'rotate-90': showValueSource }"
            />
          </Button>
        </CollapsibleTrigger>

        <CollapsibleContent class="mt-4">
          <ValueSourceEditor
            :field-type="field?.type || FieldType.TEXT"
            :value-source="field?.valueSource"
            @update:value-source="updateValueSource"
          />
        </CollapsibleContent>
      </Collapsible>
    </CardContent>
  </Card>
</template>
