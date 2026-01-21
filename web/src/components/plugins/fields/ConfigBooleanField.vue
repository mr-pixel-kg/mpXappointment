<script setup lang="ts">
import { computed } from 'vue';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import type { ConfigField } from '@/types';

const props = defineProps<{
  fieldKey: string;
  config: ConfigField;
  modelValue?: boolean | null;
  inheritedValue?: boolean | null;
  error?: string;
  disabled?: boolean;
}>();

const emit = defineEmits<{
  'update:modelValue': [value: boolean];
}>();

const value = computed({
  get: () => props.modelValue ?? props.inheritedValue ?? false,
  set: (val) => emit('update:modelValue', val),
});

const showInheritedBadge = computed(
  () =>
    props.inheritedValue !== undefined &&
    props.inheritedValue !== null &&
    (props.modelValue === null || props.modelValue === undefined),
);
</script>

<template>
  <div class="flex items-center justify-between rounded-lg border p-4">
    <div class="space-y-0.5">
      <Label :for="fieldKey" class="flex items-center gap-2 text-base">
        {{ fieldKey }}
        <span v-if="config.required" class="text-destructive">*</span>
        <Badge v-if="showInheritedBadge" variant="outline" class="text-xs">
          {{ $t('plugins.config.inheritedFromOrg') }}
        </Badge>
      </Label>
      <p v-if="config.description" class="text-muted-foreground text-sm">
        {{ config.description }}
      </p>
      <p v-if="error" class="text-destructive text-sm">
        {{ error }}
      </p>
    </div>
    <Switch :id="fieldKey" v-model:model-value="value" :disabled="disabled" />
  </div>
</template>
