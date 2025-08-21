<script setup lang="ts">
import { computed, ref } from "vue";
import {
  Plus,
  Trash2,
  Download,
  Upload,
  List,
  Hash,
  Tag,
} from "lucide-vue-next";

import {
  FieldType,
  ValueSource,
  ValueSourceType,
  StringArrayValueSource,
  NumberArrayValueSource,
  LabelValueArrayValueSource,
  LabelValuePair,
} from "@/services/forms.service";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription } from "@/components/ui/alert";

const props = defineProps<{
  fieldType: FieldType;
  valueSource?: ValueSource;
}>();

const emit = defineEmits<{
  "update:value-source": [valueSource: ValueSource];
}>();

const selectedType = ref<ValueSourceType>(
  props.valueSource?.type || ValueSourceType.STRING_ARRAY,
);
const bulkInput = ref("");


const stringValues = computed(() => {
  if (props.valueSource?.type === ValueSourceType.STRING_ARRAY) {
    return props.valueSource.values;
  }
  return [];
});

const numberValues = computed(() => {
  if (props.valueSource?.type === ValueSourceType.NUMBER_ARRAY) {
    return props.valueSource.values;
  }
  return [];
});

const labelValuePairs = computed(() => {
  if (props.valueSource?.type === ValueSourceType.LABEL_VALUE_ARRAY) {
    return props.valueSource.values;
  }
  return [];
});

function updateValueSourceType(type: ValueSourceType) {
  selectedType.value = type;

  let newValueSource: ValueSource;

  switch (type) {
    case ValueSourceType.STRING_ARRAY:
      newValueSource = {
        type: ValueSourceType.STRING_ARRAY,
        values: [],
      };
      break;
    case ValueSourceType.NUMBER_ARRAY:
      newValueSource = {
        type: ValueSourceType.NUMBER_ARRAY,
        values: [],
      };
      break;
    case ValueSourceType.LABEL_VALUE_ARRAY:
      newValueSource = {
        type: ValueSourceType.LABEL_VALUE_ARRAY,
        values: [],
      };
      break;
  }

  emit("update:value-source", newValueSource);
}

function addStringValue() {
  if (props.valueSource?.type !== ValueSourceType.STRING_ARRAY) return;

  const newValueSource: StringArrayValueSource = {
    type: ValueSourceType.STRING_ARRAY,
    values: [...props.valueSource.values, ""],
  };

  emit("update:value-source", newValueSource);
}

function updateStringValue(index: number, value: string) {
  if (props.valueSource?.type !== ValueSourceType.STRING_ARRAY) return;

  const newValues = [...props.valueSource.values];
  newValues[index] = value;

  const newValueSource: StringArrayValueSource = {
    type: ValueSourceType.STRING_ARRAY,
    values: newValues,
  };

  emit("update:value-source", newValueSource);
}

function removeStringValue(index: number) {
  if (props.valueSource?.type !== ValueSourceType.STRING_ARRAY) return;

  const newValues = [...props.valueSource.values];
  newValues.splice(index, 1);

  const newValueSource: StringArrayValueSource = {
    type: ValueSourceType.STRING_ARRAY,
    values: newValues,
  };

  emit("update:value-source", newValueSource);
}

function addNumberValue() {
  if (props.valueSource?.type !== ValueSourceType.NUMBER_ARRAY) return;

  const newValueSource: NumberArrayValueSource = {
    type: ValueSourceType.NUMBER_ARRAY,
    values: [...props.valueSource.values, 0],
  };

  emit("update:value-source", newValueSource);
}

function updateNumberValue(index: number, value: number) {
  if (props.valueSource?.type !== ValueSourceType.NUMBER_ARRAY) return;

  const newValues = [...props.valueSource.values];
  newValues[index] = value;

  const newValueSource: NumberArrayValueSource = {
    type: ValueSourceType.NUMBER_ARRAY,
    values: newValues,
  };

  emit("update:value-source", newValueSource);
}

function removeNumberValue(index: number) {
  if (props.valueSource?.type !== ValueSourceType.NUMBER_ARRAY) return;

  const newValues = [...props.valueSource.values];
  newValues.splice(index, 1);

  const newValueSource: NumberArrayValueSource = {
    type: ValueSourceType.NUMBER_ARRAY,
    values: newValues,
  };

  emit("update:value-source", newValueSource);
}

function addLabelValuePair() {
  if (props.valueSource?.type !== ValueSourceType.LABEL_VALUE_ARRAY) return;

  const newValueSource: LabelValueArrayValueSource = {
    type: ValueSourceType.LABEL_VALUE_ARRAY,
    values: [...props.valueSource.values, { label: "", value: "" }],
  };

  emit("update:value-source", newValueSource);
}

function updateLabelValuePair(index: number, updates: Partial<LabelValuePair>) {
  if (props.valueSource?.type !== ValueSourceType.LABEL_VALUE_ARRAY) return;

  const newValues = [...props.valueSource.values];
  newValues[index] = { ...newValues[index], ...updates };

  const newValueSource: LabelValueArrayValueSource = {
    type: ValueSourceType.LABEL_VALUE_ARRAY,
    values: newValues,
  };

  emit("update:value-source", newValueSource);
}

function removeLabelValuePair(index: number) {
  if (props.valueSource?.type !== ValueSourceType.LABEL_VALUE_ARRAY) return;

  const newValues = [...props.valueSource.values];
  newValues.splice(index, 1);

  const newValueSource: LabelValueArrayValueSource = {
    type: ValueSourceType.LABEL_VALUE_ARRAY,
    values: newValues,
  };

  emit("update:value-source", newValueSource);
}

function processBulkInput() {
  const lines = bulkInput.value.split("\n").filter((line) => line.trim());

  if (selectedType.value === ValueSourceType.STRING_ARRAY) {
    const newValueSource: StringArrayValueSource = {
      type: ValueSourceType.STRING_ARRAY,
      values: lines.map((line) => line.trim()),
    };
    emit("update:value-source", newValueSource);
  } else if (selectedType.value === ValueSourceType.NUMBER_ARRAY) {
    const numbers = lines
      .map((line) => parseFloat(line.trim()))
      .filter((num) => !isNaN(num));

    const newValueSource: NumberArrayValueSource = {
      type: ValueSourceType.NUMBER_ARRAY,
      values: numbers,
    };
    emit("update:value-source", newValueSource);
  } else if (selectedType.value === ValueSourceType.LABEL_VALUE_ARRAY) {
    const pairs = lines
      .map((line) => {
        const parts = line.split("|").map((part) => part.trim());
        return {
          label: parts[0] || "",
          value: parts[1] || parts[0] || "",
        };
      })
      .filter((pair) => pair.label);

    const newValueSource: LabelValueArrayValueSource = {
      type: ValueSourceType.LABEL_VALUE_ARRAY,
      values: pairs,
    };
    emit("update:value-source", newValueSource);
  }

  bulkInput.value = "";
}

function exportValues() {
  let content = "";

  if (props.valueSource?.type === ValueSourceType.STRING_ARRAY) {
    content = props.valueSource.values.join("\n");
  } else if (props.valueSource?.type === ValueSourceType.NUMBER_ARRAY) {
    content = props.valueSource.values.map(String).join("\n");
  } else if (props.valueSource?.type === ValueSourceType.LABEL_VALUE_ARRAY) {
    content = props.valueSource.values
      .map((pair) => `${pair.label}|${pair.value}`)
      .join("\n");
  }

  const blob = new Blob([content], { type: "text/plain" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `form-values-${selectedType.value}.txt`;
  link.click();
  URL.revokeObjectURL(url);
}

// Initialize with default value source if none exists
if (!props.valueSource) {
  updateValueSourceType(selectedType.value);
}
</script>

<template>
  <div class="value-source-editor space-y-6">
    <!-- Value Source Type Selection -->
    <div class="space-y-2">
      <Label class="text-sm font-medium">Value Source Type</Label>
      <Select
        :model-value="selectedType"
        @update:model-value="updateValueSourceType"
      >
        <SelectTrigger>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem :value="ValueSourceType.STRING_ARRAY">
            <div class="flex items-center gap-2">
              <List class="w-4 h-4" />
              String Array
            </div>
          </SelectItem>
          <SelectItem :value="ValueSourceType.NUMBER_ARRAY">
            <div class="flex items-center gap-2">
              <Hash class="w-4 h-4" />
              Number Array
            </div>
          </SelectItem>
          <SelectItem :value="ValueSourceType.LABEL_VALUE_ARRAY">
            <div class="flex items-center gap-2">
              <Tag class="w-4 h-4" />
              Label-Value Pairs
            </div>
          </SelectItem>
        </SelectContent>
      </Select>
    </div>

    <Tabs default-value="manual" class="w-full">
      <TabsList class="grid w-full grid-cols-2">
        <TabsTrigger value="manual">Manual Entry</TabsTrigger>
        <TabsTrigger value="bulk">Bulk Import</TabsTrigger>
      </TabsList>

      <!-- Manual Entry -->
      <TabsContent value="manual" class="space-y-4">
        <!-- String Array -->
        <div
          v-if="selectedType === ValueSourceType.STRING_ARRAY"
          class="space-y-4"
        >
          <div class="flex items-center justify-between">
            <Label class="text-sm font-medium">String Values</Label>
            <div class="flex gap-2">
              <Button
                size="sm"
                variant="outline"
                :disabled="stringValues.length === 0"
                @click="exportValues"
              >
                <Download class="w-4 h-4 mr-2" />
                Export
              </Button>
              <Button size="sm" @click="addStringValue">
                <Plus class="w-4 h-4 mr-2" />
                Add Value
              </Button>
            </div>
          </div>

          <div
            v-if="stringValues.length === 0"
            class="text-center py-8 text-gray-500"
          >
            <List class="w-8 h-8 mx-auto mb-2 opacity-50" />
            <p class="text-sm">No values added yet</p>
          </div>

          <div v-else class="space-y-2">
            <div
              v-for="(value, index) in stringValues"
              :key="index"
              class="flex items-center gap-2"
            >
              <Input
                :model-value="value"
                placeholder="Enter value"
                @update:model-value="
                  (newValue) => updateStringValue(index, newValue)
                "
              />
              <Button
                variant="ghost"
                size="sm"
                @click="removeStringValue(index)"
              >
                <Trash2 class="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>

        <!-- Number Array -->
        <div
          v-else-if="selectedType === ValueSourceType.NUMBER_ARRAY"
          class="space-y-4"
        >
          <div class="flex items-center justify-between">
            <Label class="text-sm font-medium">Number Values</Label>
            <div class="flex gap-2">
              <Button
                size="sm"
                variant="outline"
                :disabled="numberValues.length === 0"
                @click="exportValues"
              >
                <Download class="w-4 h-4 mr-2" />
                Export
              </Button>
              <Button size="sm" @click="addNumberValue">
                <Plus class="w-4 h-4 mr-2" />
                Add Value
              </Button>
            </div>
          </div>

          <div
            v-if="numberValues.length === 0"
            class="text-center py-8 text-gray-500"
          >
            <Hash class="w-8 h-8 mx-auto mb-2 opacity-50" />
            <p class="text-sm">No values added yet</p>
          </div>

          <div v-else class="space-y-2">
            <div
              v-for="(value, index) in numberValues"
              :key="index"
              class="flex items-center gap-2"
            >
              <Input
                :model-value="value"
                type="number"
                placeholder="Enter number"
                @update:model-value="
                  (newValue) => updateNumberValue(index, Number(newValue))
                "
              />
              <Button
                variant="ghost"
                size="sm"
                @click="removeNumberValue(index)"
              >
                <Trash2 class="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>

        <!-- Label-Value Pairs -->
        <div
          v-else-if="selectedType === ValueSourceType.LABEL_VALUE_ARRAY"
          class="space-y-4"
        >
          <div class="flex items-center justify-between">
            <Label class="text-sm font-medium">Label-Value Pairs</Label>
            <div class="flex gap-2">
              <Button
                size="sm"
                variant="outline"
                :disabled="labelValuePairs.length === 0"
                @click="exportValues"
              >
                <Download class="w-4 h-4 mr-2" />
                Export
              </Button>
              <Button size="sm" @click="addLabelValuePair">
                <Plus class="w-4 h-4 mr-2" />
                Add Pair
              </Button>
            </div>
          </div>

          <div
            v-if="labelValuePairs.length === 0"
            class="text-center py-8 text-gray-500"
          >
            <Tag class="w-8 h-8 mx-auto mb-2 opacity-50" />
            <p class="text-sm">No pairs added yet</p>
          </div>

          <div v-else class="space-y-3">
            <div
              v-for="(pair, index) in labelValuePairs"
              :key="index"
              class="flex items-center gap-2"
            >
              <div class="flex-1">
                <Input
                  :model-value="pair.label"
                  placeholder="Display label"
                  @update:model-value="
                    (label) => updateLabelValuePair(index, { label })
                  "
                />
              </div>
              <div class="flex-1">
                <Input
                  :model-value="pair.value"
                  placeholder="Internal value"
                  @update:model-value="
                    (value) => updateLabelValuePair(index, { value })
                  "
                />
              </div>
              <Button
                variant="ghost"
                size="sm"
                @click="removeLabelValuePair(index)"
              >
                <Trash2 class="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>
      </TabsContent>

      <!-- Bulk Import -->
      <TabsContent value="bulk" class="space-y-4">
        <Card>
          <CardHeader>
            <CardTitle class="text-base">Bulk Import</CardTitle>
            <CardDescription>
              <span v-if="selectedType === ValueSourceType.STRING_ARRAY">
                Enter one value per line
              </span>
              <span v-else-if="selectedType === ValueSourceType.NUMBER_ARRAY">
                Enter one number per line
              </span>
              <span
                v-else-if="selectedType === ValueSourceType.LABEL_VALUE_ARRAY"
              >
                Enter one pair per line in format: Label|Value
              </span>
            </CardDescription>
          </CardHeader>

          <CardContent class="space-y-4">
            <Textarea
              v-model="bulkInput"
              :placeholder="
                selectedType === ValueSourceType.STRING_ARRAY
                  ? 'Option 1\nOption 2\nOption 3'
                  : selectedType === ValueSourceType.NUMBER_ARRAY
                    ? '1\n2\n3'
                    : 'First Option|value1\nSecond Option|value2\nThird Option|value3'
              "
              rows="8"
              class="font-mono text-sm"
            />

            <div class="flex gap-2">
              <Button :disabled="!bulkInput.trim()" @click="processBulkInput">
                <Upload class="w-4 h-4 mr-2" />
                Import Values
              </Button>

              <Button variant="outline" @click="bulkInput = ''"> Clear </Button>
            </div>
          </CardContent>
        </Card>

        <Alert>
          <AlertDescription>
            <strong>Tips:</strong>
            <ul class="list-disc list-inside mt-2 space-y-1">
              <li v-if="selectedType === ValueSourceType.STRING_ARRAY">
                Each line becomes a separate option
              </li>
              <li v-else-if="selectedType === ValueSourceType.NUMBER_ARRAY">
                Only valid numbers will be imported
              </li>
              <li
                v-else-if="selectedType === ValueSourceType.LABEL_VALUE_ARRAY"
              >
                Use the pipe character (|) to separate label from value
              </li>
              <li>Empty lines are automatically ignored</li>
            </ul>
          </AlertDescription>
        </Alert>
      </TabsContent>
    </Tabs>
  </div>
</template>
