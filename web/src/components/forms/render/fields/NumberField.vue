<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { FormField } from '@/types';

const props = defineProps<{
  field: FormField;
  modelValue?: number | null;
  error?: string;
  disabled?: boolean;
}>();

const emit = defineEmits<{
  'update:modelValue': [value: number | null];
}>();

const { t } = useI18n();

const value = computed({
  get: () =>
    props.modelValue !== null && props.modelValue !== undefined ? String(props.modelValue) : '',
  set: (val) => {
    if (val === '') {
      emit('update:modelValue', null);
    } else {
      const num = Number(val);
      emit('update:modelValue', isNaN(num) ? null : num);
    }
  },
});
</script>

<template>
  <div class="space-y-2">
    <Label :for="field.id" class="flex items-center gap-1">
      {{ field.label }}
      <span v-if="field.required" class="text-destructive">*</span>
    </Label>
    <Input
      :id="field.id"
      v-model="value"
      type="number"
      :placeholder="field.placeholder || t('forms.render.fields.number.placeholder')"
      :min="field.validation?.min"
      :max="field.validation?.max"
      :disabled="disabled"
      :class="{ 'border-destructive': error }"
    />
    <p v-if="field.description" class="text-muted-foreground text-sm">
      {{ field.description }}
    </p>
    <p v-if="error" class="text-destructive text-sm">
      {{ error }}
    </p>
  </div>
</template>
