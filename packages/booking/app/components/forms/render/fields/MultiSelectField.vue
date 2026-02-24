<script setup lang="ts">
import { computed } from 'vue';
import { Check, X } from 'lucide-vue-next';
import { Badge } from '~/components/ui/badge';
import { Button } from '~/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger } from '~/components/ui/select';
import type { FormField } from '~/types';
import BaseInputField from './BaseInputField.vue';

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
  <BaseInputField :field="field" :error="error" :disabled="disabled">
    <template #default="{ fieldId, disabled: isDisabled, hasError, ariaDescribedby, ariaInvalid }">
      <div>
        <div v-if="selectedValues.length > 0" class="mb-2 flex flex-wrap gap-1">
          <Badge v-for="val in selectedValues" :key="val" variant="secondary" class="gap-1">
            {{ getOptionLabel(val) }}
            <Button
              variant="ghost"
              size="icon"
              class="h-4 w-4 p-0 hover:bg-transparent"
              :disabled="isDisabled"
              :aria-label="
                t('forms.render.fields.multiselect.remove', { item: getOptionLabel(val) })
              "
              @click="removeValue(val)"
            >
              <X class="h-3 w-3" />
            </Button>
          </Badge>
        </div>

        <Select
          v-if="availableOptions.length > 0"
          :disabled="isDisabled"
          @update:model-value="(v) => addValue(v as string)"
        >
          <SelectTrigger
            :id="fieldId"
            :class="{ 'border-destructive': hasError }"
            :aria-describedby="ariaDescribedby"
            :aria-invalid="ariaInvalid"
          >
            <span class="text-muted-foreground">
              {{ field.placeholder || t('forms.render.fields.multiselect.placeholder') }}
            </span>
          </SelectTrigger>
          <SelectContent>
            <SelectItem
              v-for="option in availableOptions"
              :key="option.value"
              :value="option.value"
            >
              <div class="flex items-center gap-2">
                <Check v-if="selectedValues.includes(option.value)" class="h-4 w-4" />
                <span :class="{ 'pl-6': !selectedValues.includes(option.value) }">
                  {{ option.label || option.value }}
                </span>
              </div>
            </SelectItem>
          </SelectContent>
        </Select>
      </div>
    </template>
  </BaseInputField>
</template>
