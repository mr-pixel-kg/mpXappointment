<script setup lang="ts">
import { computed } from 'vue';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import type { ConfigField } from '@/types';

const props = defineProps<{
  fieldKey: string;
  config: ConfigField;
  modelValue?: string | null;
  inheritedValue?: string | null;
  error?: string;
  disabled?: boolean;
}>();

const emit = defineEmits<{
  'update:modelValue': [value: string];
}>();

const value = computed({
  get: () => props.modelValue ?? '',
  set: (val) => emit('update:modelValue', val),
});

const showInheritedBadge = computed(
  () => props.inheritedValue !== undefined && props.inheritedValue !== null && !props.modelValue,
);
</script>

<template>
  <div class="space-y-2">
    <Label :for="fieldKey" class="flex items-center gap-2">
      {{ fieldKey }}
      <span v-if="config.required" class="text-destructive">*</span>
      <Badge v-if="showInheritedBadge" variant="outline" class="text-xs">
        {{ $t('plugins.config.inheritedFromOrg') }}
      </Badge>
    </Label>
    <Input
      :id="fieldKey"
      v-model="value"
      type="text"
      :placeholder="showInheritedBadge ? String(inheritedValue) : ''"
      :disabled="disabled"
      :class="{ 'border-destructive': error }"
    />
    <p v-if="config.description" class="text-muted-foreground text-sm">
      {{ config.description }}
    </p>
    <p v-if="error" class="text-destructive text-sm">
      {{ error }}
    </p>
  </div>
</template>
