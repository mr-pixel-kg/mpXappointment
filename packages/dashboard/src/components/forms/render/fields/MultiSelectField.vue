<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { Check, X } from 'lucide-vue-next';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select';
import type { FormField } from '@/types';

const props = defineProps<{
  field: FormField;
  modelValue?: string[] | null;
  error?: string;
  disabled?: boolean;
}>();

const emit = defineEmits<{
  'update:modelValue': [value: string[]];
}>();

const { t } = useI18n();

const selectedValues = computed(() => props.modelValue ?? []);
const options = computed(() => props.field.options ?? []);

const availableOptions = computed(() =>
  options.value.filter((opt) => !selectedValues.value.includes(opt.value)),
);

function addValue(value: string) {
  if (!selectedValues.value.includes(value)) {
    emit('update:modelValue', [...selectedValues.value, value]);
  }
}

function removeValue(value: string) {
  emit(
    'update:modelValue',
    selectedValues.value.filter((v) => v !== value),
  );
}

function getOptionLabel(value: string): string {
  const opt = options.value.find((o) => o.value === value);
  return opt?.label || value;
}
</script>

<template>
  <div class="space-y-2">
    <Label :for="field.id" class="flex items-center gap-1">
      {{ field.label }}
      <span v-if="field.required" class="text-destructive">*</span>
    </Label>

    <div v-if="selectedValues.length > 0" class="mb-2 flex flex-wrap gap-1">
      <Badge v-for="val in selectedValues" :key="val" variant="secondary" class="gap-1">
        {{ getOptionLabel(val) }}
        <Button
          variant="ghost"
          size="icon"
          class="h-4 w-4 p-0 hover:bg-transparent"
          :disabled="disabled"
          @click="removeValue(val)"
        >
          <X class="h-3 w-3" />
        </Button>
      </Badge>
    </div>

    <Select
      v-if="availableOptions.length > 0"
      :disabled="disabled"
      @update:model-value="(v) => addValue(v as string)"
    >
      <SelectTrigger :id="field.id" :class="{ 'border-destructive': error }">
        <span class="text-muted-foreground">
          {{ field.placeholder || t('forms.render.fields.multiselect.placeholder') }}
        </span>
      </SelectTrigger>
      <SelectContent>
        <SelectItem v-for="option in availableOptions" :key="option.value" :value="option.value">
          <div class="flex items-center gap-2">
            <Check v-if="selectedValues.includes(option.value)" class="h-4 w-4" />
            <span :class="{ 'pl-6': !selectedValues.includes(option.value) }">
              {{ option.label || option.value }}
            </span>
          </div>
        </SelectItem>
      </SelectContent>
    </Select>

    <p v-if="field.description" class="text-muted-foreground text-sm">
      {{ field.description }}
    </p>
    <p v-if="error" class="text-destructive text-sm">
      {{ error }}
    </p>
  </div>
</template>
