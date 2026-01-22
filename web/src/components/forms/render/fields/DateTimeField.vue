<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { FormField } from '@/types';

const props = defineProps<{
  field: FormField;
  modelValue?: { date: string; time: string } | null;
  error?: string;
  disabled?: boolean;
}>();

const emit = defineEmits<{
  'update:modelValue': [value: { date: string; time: string }];
}>();

const { t } = useI18n();

const dateValue = computed({
  get: () => props.modelValue?.date ?? '',
  set: (val) => emit('update:modelValue', { date: val, time: props.modelValue?.time ?? '' }),
});

const timeValue = computed({
  get: () => props.modelValue?.time ?? '',
  set: (val) => emit('update:modelValue', { date: props.modelValue?.date ?? '', time: val }),
});
</script>

<template>
  <div class="space-y-2">
    <Label class="flex items-center gap-1">
      {{ field.label }}
      <span v-if="field.required" class="text-destructive">*</span>
    </Label>
    <div class="flex gap-2">
      <Input
        :id="`${field.id}-date`"
        v-model="dateValue"
        type="date"
        :placeholder="t('forms.render.fields.datetime.datePlaceholder')"
        :disabled="disabled"
        :class="{ 'border-destructive': error }"
        class="flex-1"
      />
      <Input
        :id="`${field.id}-time`"
        v-model="timeValue"
        type="time"
        :placeholder="t('forms.render.fields.datetime.timePlaceholder')"
        :disabled="disabled"
        :class="{ 'border-destructive': error }"
        class="w-32"
      />
    </div>
    <p v-if="field.description" class="text-muted-foreground text-sm">
      {{ field.description }}
    </p>
    <p v-if="error" class="text-destructive text-sm">
      {{ error }}
    </p>
  </div>
</template>
