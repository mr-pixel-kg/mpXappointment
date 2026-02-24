<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { Textarea } from '@/components/ui/textarea';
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
</script>

<template>
  <div class="space-y-2">
    <Label :for="field.id" class="flex items-center gap-1">
      {{ field.label }}
      <span v-if="field.required" class="text-destructive">*</span>
    </Label>
    <Textarea
      :id="field.id"
      v-model="value"
      :placeholder="field.placeholder || t('forms.render.fields.textarea.placeholder')"
      :disabled="disabled"
      :class="{ 'border-destructive': error }"
      :rows="4"
    />
    <p v-if="field.description" class="text-muted-foreground text-sm">
      {{ field.description }}
    </p>
    <p v-if="error" class="text-destructive text-sm">
      {{ error }}
    </p>
  </div>
</template>
