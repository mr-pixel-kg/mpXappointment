<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import type { FormField } from '@/types';

const props = defineProps<{
  field: FormField;
  modelValue?: string | null;
  error?: string;
  disabled?: boolean;
}>();

const emit = defineEmits<{
  'update:modelValue': [value: string];
}>();

const { t } = useI18n();

const value = computed({
  get: () => props.modelValue ?? '',
  set: (val) => emit('update:modelValue', val),
});

const options = computed(() => props.field.options ?? []);
</script>

<template>
  <div class="space-y-2">
    <Label :for="field.id" class="flex items-center gap-1">
      {{ field.label }}
      <span v-if="field.required" class="text-destructive">*</span>
    </Label>
    <Select v-model="value" :disabled="disabled">
      <SelectTrigger :id="field.id" :class="{ 'border-destructive': error }">
        <SelectValue
          :placeholder="field.placeholder || t('forms.render.fields.select.placeholder')"
        />
      </SelectTrigger>
      <SelectContent>
        <SelectItem v-for="option in options" :key="option.value" :value="option.value">
          {{ option.label || option.value }}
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
