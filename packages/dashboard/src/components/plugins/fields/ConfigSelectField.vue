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
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Field, FieldLabel, FieldDescription, FieldError } from '@/components/ui/field';
import { AlertCircle, Pencil } from 'lucide-vue-next';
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
  <Field :data-invalid="!!error || undefined">
    <FieldLabel :for="fieldKey">
      {{ config.label || fieldKey }}
      <span
        v-if="config.required"
        class="text-destructive"
      >*</span>
      <Badge
        v-if="showInheritedBadge"
        variant="outline"
        class="text-xs font-normal"
      >
        {{ t('plugins.config.inheritedFromOrg') }}
      </Badge>
    </FieldLabel>

    <div
      v-if="config.dynamicOptions && !dependenciesMet"
      class="text-muted-foreground bg-muted/50 flex items-center gap-2 rounded-md border px-3 py-2.5 text-sm"
    >
      <AlertCircle class="h-4 w-4 shrink-0" />
      {{ t('plugins.config.fields.select.fillDependencies') }}
    </div>

    <div
      v-else-if="availableOptions.length === 0 && !config.allowCustomValue"
      class="text-muted-foreground bg-muted/50 rounded-md border px-3 py-2.5 text-sm"
    >
      {{ t('plugins.config.fields.select.noOptions') }}
    </div>

    <div
      v-else-if="!showCustomInput"
      class="flex gap-2"
    >
      <Select
        v-model="value"
        :disabled="disabled"
      >
        <SelectTrigger
          :id="fieldKey"
          class="flex-1"
          :aria-invalid="!!error || undefined"
        >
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
          <SelectItem
            v-for="option in availableOptions"
            :key="option.value"
            :value="option.value"
          >
            <div>
              <span>{{ option.label }}</span>
              <span
                v-if="option.description"
                class="text-muted-foreground ml-2 text-xs"
              >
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
        size="icon"
        :disabled="disabled"
        @click="showCustomInput = true"
      >
        <Pencil class="h-4 w-4" />
      </Button>
    </div>

    <div
      v-else
      class="flex gap-2"
    >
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
        :disabled="disabled || !customValue"
        @click="submitCustomValue"
      >
        {{ t('common.actions.apply') }}
      </Button>
      <Button
        type="button"
        variant="ghost"
        :disabled="disabled"
        @click="cancelCustomInput"
      >
        {{ t('common.actions.cancel') }}
      </Button>
    </div>

    <FieldDescription v-if="config.description">
      {{ config.description }}
    </FieldDescription>
    <FieldError
      v-if="error"
      :errors="[error]"
    />
  </Field>
</template>
