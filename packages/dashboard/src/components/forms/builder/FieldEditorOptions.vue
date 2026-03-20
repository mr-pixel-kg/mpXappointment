<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { Plus, X, GripVertical } from 'lucide-vue-next';
import draggable from 'vuedraggable';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Field, FieldLabel, FieldDescription } from '@/components/ui/field';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { FieldOption } from '@/types';

const props = defineProps<{
  options: FieldOption[];
  columns?: number;
  allowOther?: boolean;
}>();

const emit = defineEmits<{
  'update:options': [options: FieldOption[]];
  'update:columns': [columns: number | undefined];
  'update:allowOther': [allowOther: boolean];
}>();

const { t } = useI18n();

function getItemKey(_item: FieldOption, index: number) {
  return index;
}

function updateOption(index: number, updates: Partial<FieldOption>) {
  const newOptions = props.options.map((opt, i) => (i === index ? { ...opt, ...updates } : opt));
  emit('update:options', newOptions);
}

function addOption() {
  emit('update:options', [
    ...props.options,
    { value: `option${props.options.length + 1}`, label: '' },
  ]);
}

function removeOption(index: number) {
  if (props.options.length <= 1) return;
  emit(
    'update:options',
    props.options.filter((_, i) => i !== index),
  );
}

function reorderOptions(newOptions: FieldOption[]) {
  emit('update:options', newOptions);
}
</script>

<template>
  <div class="space-y-4">
    <div class="space-y-2">
      <FieldLabel>{{ t('forms.builder.fieldOptions') }}</FieldLabel>
      <draggable
        :model-value="options"
        :item-key="getItemKey"
        handle=".drag-handle"
        ghost-class="opacity-50"
        class="space-y-2"
        @update:model-value="reorderOptions"
      >
        <template #item="{ element: option, index }">
          <div class="flex items-center gap-2">
            <div class="drag-handle text-muted-foreground cursor-grab">
              <GripVertical class="h-4 w-4" />
            </div>
            <Input
              :model-value="option.label"
              :placeholder="t('forms.builder.optionPlaceholder', { n: index + 1 })"
              class="flex-1"
              @update:model-value="updateOption(index, { label: $event as string })"
            />
            <Input
              :model-value="option.value"
              :placeholder="t('forms.builder.optionValue')"
              class="w-24"
              @update:model-value="updateOption(index, { value: $event as string })"
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              class="h-8 w-8 shrink-0"
              :disabled="options.length <= 1"
              @click="removeOption(index)"
            >
              <X class="h-4 w-4" />
            </Button>
          </div>
        </template>
      </draggable>
      <Button
        type="button"
        variant="outline"
        size="sm"
        class="w-full"
        @click="addOption"
      >
        <Plus class="mr-2 h-4 w-4" />
        {{ t('forms.builder.addOption') }}
      </Button>
    </div>

    <Field>
      <FieldLabel>{{ t('forms.builder.optionColumns') }}</FieldLabel>
      <Select
        :model-value="String(columns ?? 1)"
        @update:model-value="emit('update:columns', $event === '1' ? undefined : Number($event))"
      >
        <SelectTrigger>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="1">
            {{ t('forms.builder.columns.one') }}
          </SelectItem>
          <SelectItem value="2">
            {{ t('forms.builder.columns.two') }}
          </SelectItem>
          <SelectItem value="3">
            {{ t('forms.builder.columns.three') }}
          </SelectItem>
          <SelectItem value="4">
            {{ t('forms.builder.columns.four') }}
          </SelectItem>
        </SelectContent>
      </Select>
      <FieldDescription>{{ t('forms.builder.optionColumnsDescription') }}</FieldDescription>
    </Field>

    <Field
      orientation="horizontal"
      class="items-center justify-between"
    >
      <div>
        <FieldLabel>{{ t('forms.builder.allowOther') }}</FieldLabel>
        <FieldDescription>{{ t('forms.builder.allowOtherDescription') }}</FieldDescription>
      </div>
      <Switch
        :model-value="allowOther ?? false"
        @update:model-value="emit('update:allowOther', $event)"
      />
    </Field>
  </div>
</template>
