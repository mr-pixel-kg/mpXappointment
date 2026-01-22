<script setup lang="ts">
import { ref, computed } from 'vue';
import { useI18n } from 'vue-i18n';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { AlertCircle } from 'lucide-vue-next';
import type { ConfigField } from '@/types';

const props = defineProps<{
  fieldKey: string;
  config: ConfigField;
  modelValue?: string | null;
  inheritedValue?: string | null;
  error?: string;
  disabled?: boolean;
  formData?: Record<string, unknown>;
}>();

const emit = defineEmits<{ 'update:modelValue': [value: string] }>();
const { t } = useI18n();

const value = computed({
  get: () => props.modelValue ?? '',
  set: (val) => emit('update:modelValue', val),
});

const showInheritedBadge = computed(() => props.inheritedValue != null && !props.modelValue);

const dependenciesMet = computed(() => {
  if (!props.config.dynamicOptions?.dependsOn || !props.formData) return true;
  return props.config.dynamicOptions.dependsOn.every(
    (dep) => props.formData![dep] !== undefined && props.formData![dep] !== '',
  );
});

const availableOptions = computed(() => props.config.options ?? []);

const selectedLabel = computed(() => {
  if (!value.value) return null;
  const option = availableOptions.value.find((opt) => opt.value === value.value);
  return option?.label ?? value.value;
});

const showCustomInput = ref(false);
const customValue = ref('');

function submitCustomValue() {
  if (customValue.value) {
    emit('update:modelValue', customValue.value);
    showCustomInput.value = false;
    customValue.value = '';
  }
}

function cancelCustomInput() {
  showCustomInput.value = false;
  customValue.value = '';
}
</script>

<template>
  <div class="space-y-2">
    <Label :for="fieldKey" class="flex items-center gap-2">
      {{ fieldKey }}
      <span v-if="config.required" class="text-destructive">*</span>
      <Badge v-if="showInheritedBadge" variant="outline" class="text-xs">
        {{ t('plugins.config.inheritedFromOrg') }}
      </Badge>
    </Label>

    <div
      v-if="config.dynamicOptions && !dependenciesMet"
      class="text-muted-foreground bg-muted flex items-center gap-2 rounded-md p-3 text-sm"
    >
      <AlertCircle class="h-4 w-4 shrink-0" />
      {{ t('plugins.config.fields.select.fillDependencies') }}
    </div>

    <div
      v-else-if="availableOptions.length === 0 && !config.allowCustomValue"
      class="text-muted-foreground bg-muted rounded-md p-3 text-sm"
    >
      {{ t('plugins.config.fields.select.noOptions') }}
    </div>

    <div v-else-if="!showCustomInput" class="flex gap-2">
      <Select v-model="value" :disabled="disabled">
        <SelectTrigger :id="fieldKey" class="flex-1" :class="{ 'border-destructive': error }">
          <SelectValue
            :placeholder="
              showInheritedBadge
                ? String(inheritedValue)
                : t('plugins.config.fields.select.placeholder')
            "
          >
            <span v-if="selectedLabel">{{ selectedLabel }}</span>
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          <SelectItem v-for="option in availableOptions" :key="option.value" :value="option.value">
            <div class="flex flex-col">
              <span>{{ option.label }}</span>
              <span v-if="option.description" class="text-muted-foreground text-xs">
                {{ option.description }}
              </span>
            </div>
          </SelectItem>
        </SelectContent>
      </Select>

      <Button
        v-if="config.allowCustomValue"
        type="button"
        variant="outline"
        size="sm"
        :disabled="disabled"
        @click="showCustomInput = true"
      >
        {{ t('plugins.config.fields.select.enterCustom') }}
      </Button>
    </div>

    <div v-else class="flex gap-2">
      <Input
        v-model="customValue"
        :placeholder="t('plugins.config.fields.select.customPlaceholder')"
        class="flex-1"
        :disabled="disabled"
        @keyup.enter="submitCustomValue"
      />
      <Button
        type="button"
        variant="outline"
        size="sm"
        :disabled="disabled || !customValue"
        @click="submitCustomValue"
      >
        {{ t('common.actions.apply') }}
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        :disabled="disabled"
        @click="cancelCustomInput"
      >
        {{ t('common.actions.cancel') }}
      </Button>
    </div>

    <p v-if="config.description" class="text-muted-foreground text-sm">
      {{ config.description }}
    </p>
    <p v-if="error" class="text-destructive text-sm">
      {{ error }}
    </p>
  </div>
</template>
