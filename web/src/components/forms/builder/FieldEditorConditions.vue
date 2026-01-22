<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { Separator } from '@/components/ui/separator';
import { Field, FieldLabel, FieldDescription } from '@/components/ui/field';
import ConditionBuilder from './ConditionBuilder.vue';
import type { ConditionGroup, FormField } from '@/types';

defineProps<{
  visibleIf?: ConditionGroup;
  requiredIf?: ConditionGroup;
  availableFields: FormField[];
}>();

const emit = defineEmits<{
  'update:visibleIf': [condition: ConditionGroup | undefined];
  'update:requiredIf': [condition: ConditionGroup | undefined];
}>();

const { t } = useI18n();
</script>

<template>
  <div class="space-y-4">
    <Field>
      <FieldLabel>{{ t('forms.builder.conditions.visibleIf') }}</FieldLabel>
      <FieldDescription>{{ t('forms.builder.conditions.visibleIfDescription') }}</FieldDescription>
      <div class="mt-2">
        <ConditionBuilder
          :condition="visibleIf"
          :available-fields="availableFields"
          @update="emit('update:visibleIf', $event)"
        />
      </div>
    </Field>

    <Separator />

    <Field>
      <FieldLabel>{{ t('forms.builder.conditions.requiredIf') }}</FieldLabel>
      <FieldDescription>{{ t('forms.builder.conditions.requiredIfDescription') }}</FieldDescription>
      <div class="mt-2">
        <ConditionBuilder
          :condition="requiredIf"
          :available-fields="availableFields"
          @update="emit('update:requiredIf', $event)"
        />
      </div>
    </Field>
  </div>
</template>
