<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { Lock, Plus, X, GripVertical } from 'lucide-vue-next';
import draggable from 'vuedraggable';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Field, FieldLabel, FieldDescription } from '@/components/ui/field';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { FIELD_TYPE_CONFIG, type FieldOption, type FormField, type FormStep } from '@/types';
import { getTemplateFieldDefinition } from '@/lib/form-templates';

const props = defineProps<{
  step: FormStep;
  fieldId: string;
}>();

const emit = defineEmits<{
  'update:step': [step: FormStep];
}>();

const { t } = useI18n();

const fieldDefinition = computed(() => {
  if (!props.step.templateType) return undefined;
  return getTemplateFieldDefinition(props.step.templateType, props.fieldId);
});

const currentField = computed(() => props.step.fields?.find((f) => f.id === props.fieldId));
const permissions = computed(() => fieldDefinition.value?.editPermissions ?? {});
const fieldTypeConfig = computed(() => {
  if (!currentField.value) return undefined;
  return FIELD_TYPE_CONFIG[currentField.value.type];
});

const currentOptions = computed(() => currentField.value?.options ?? []);

function getItemKey(_item: FieldOption, index: number) {
  return index;
}

function updateField(updates: Partial<FormField>) {
  if (!props.step.templateType) return;

  const newFields = props.step.fields?.map((f) =>
    f.id === props.fieldId ? { ...f, ...updates } : f,
  );

  const existingFieldConfig = (props.step.templateConfig?.[props.fieldId] as object) ?? {};
  const newConfig = {
    ...props.step.templateConfig,
    [props.fieldId]: {
      ...existingFieldConfig,
      ...updates,
    },
  };

  emit('update:step', {
    ...props.step,
    fields: newFields,
    templateConfig: newConfig,
  });
}

function updateOptions(newOptions: FieldOption[]) {
  updateField({ options: newOptions });
}

function updateOption(index: number, updates: Partial<FieldOption>) {
  const newOptions = currentOptions.value.map((opt, i) =>
    i === index ? { ...opt, ...updates } : opt,
  );
  updateOptions(newOptions);
}

function addOption() {
  updateOptions([
    ...currentOptions.value,
    { value: `option${currentOptions.value.length + 1}`, label: '' },
  ]);
}

function removeOption(index: number) {
  if (currentOptions.value.length <= 1) return;
  updateOptions(currentOptions.value.filter((_, i) => i !== index));
}

function reorderOptions(newOptions: FieldOption[]) {
  updateOptions(newOptions);
}
</script>

<template>
  <div
    v-if="currentField && fieldDefinition"
    class="space-y-4"
  >
    <div class="bg-muted/50 flex items-center gap-2 rounded-md border p-3">
      <Lock class="text-muted-foreground h-4 w-4" />
      <span class="text-muted-foreground text-sm">
        {{ t('forms.builder.templateField.fieldId') }}:
      </span>
      <code class="bg-muted rounded px-1.5 py-0.5 font-mono text-sm">{{ fieldId }}</code>
      <Badge
        variant="secondary"
        class="ml-auto text-xs"
      >
        {{ t('forms.builder.templateField.locked') }}
      </Badge>
    </div>

    <div class="flex items-center gap-2 text-sm">
      <Lock class="text-muted-foreground h-3 w-3" />
      <span class="text-muted-foreground">{{ t('forms.builder.templateField.fieldType') }}:</span>
      <span>{{ fieldTypeConfig ? t(fieldTypeConfig.labelKey) : currentField.type }}</span>
    </div>

    <Collapsible default-open>
      <CollapsibleTrigger
        class="hover:bg-muted/50 flex w-full items-center justify-between rounded-md p-2"
      >
        <span class="text-sm font-medium">{{ t('forms.builder.generalSettings') }}</span>
      </CollapsibleTrigger>
      <CollapsibleContent class="space-y-4 pt-2">
        <Field v-if="permissions.label">
          <FieldLabel>{{ t('forms.builder.fieldLabel') }}</FieldLabel>
          <Input
            :model-value="currentField.label"
            @update:model-value="updateField({ label: $event as string })"
          />
        </Field>
        <div
          v-else
          class="flex items-center gap-2 text-sm"
        >
          <Lock class="text-muted-foreground h-3 w-3" />
          <span class="text-muted-foreground">{{ t('forms.builder.fieldLabel') }}:</span>
          <span>{{ currentField.label }}</span>
        </div>

        <Field v-if="permissions.description">
          <FieldLabel>{{ t('forms.builder.fieldDescription') }}</FieldLabel>
          <Textarea
            :model-value="currentField.description ?? ''"
            :placeholder="t('forms.builder.fieldDescriptionPlaceholder')"
            @update:model-value="updateField({ description: ($event as string) || undefined })"
          />
        </Field>

        <Field v-if="permissions.placeholder && fieldTypeConfig?.hasPlaceholder">
          <FieldLabel>{{ t('forms.builder.fieldPlaceholder') }}</FieldLabel>
          <Input
            :model-value="currentField.placeholder ?? ''"
            :placeholder="t('forms.builder.fieldPlaceholderPlaceholder')"
            @update:model-value="updateField({ placeholder: ($event as string) || undefined })"
          />
        </Field>

        <Field
          v-if="permissions.required"
          orientation="horizontal"
          class="items-center justify-between"
        >
          <div>
            <FieldLabel>{{ t('forms.builder.fieldRequired') }}</FieldLabel>
            <FieldDescription>{{ t('forms.builder.fieldRequiredDescription') }}</FieldDescription>
          </div>
          <Switch
            :model-value="currentField.required ?? false"
            @update:model-value="updateField({ required: $event })"
          />
        </Field>
        <div
          v-else-if="currentField.required"
          class="flex items-center gap-2 text-sm"
        >
          <Lock class="text-muted-foreground h-3 w-3" />
          <span class="text-muted-foreground">{{ t('forms.builder.fieldRequired') }}:</span>
          <Badge variant="secondary">
            {{ t('forms.builder.templateField.alwaysRequired') }}
          </Badge>
        </div>
      </CollapsibleContent>
    </Collapsible>

    <Collapsible
      v-if="permissions.options && currentField.options"
      default-open
    >
      <CollapsibleTrigger
        class="hover:bg-muted/50 flex w-full items-center justify-between rounded-md p-2"
      >
        <span class="text-sm font-medium">{{ t('forms.builder.optionsSection') }}</span>
      </CollapsibleTrigger>
      <CollapsibleContent class="space-y-4 pt-2">
        <div class="space-y-2">
          <FieldLabel>{{ t('forms.builder.fieldOptions') }}</FieldLabel>
          <draggable
            :model-value="currentOptions"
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
                  :disabled="currentOptions.length <= 1"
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

        <Field v-if="permissions.defaultValue && currentOptions.length > 0">
          <FieldLabel>{{ t('forms.builder.defaultValue') }}</FieldLabel>
          <Select
            :model-value="
              currentField.defaultValue ? String(currentField.defaultValue) : '__none__'
            "
            @update:model-value="
              updateField({ defaultValue: $event === '__none__' ? undefined : $event })
            "
          >
            <SelectTrigger>
              <SelectValue :placeholder="t('forms.builder.selectDefaultValue')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__none__">
                {{ t('forms.builder.noDefault') }}
              </SelectItem>
              <SelectItem
                v-for="(option, index) in currentOptions"
                :key="index"
                :value="option.value"
              >
                {{ option.label || option.value }}
              </SelectItem>
            </SelectContent>
          </Select>
          <FieldDescription>{{ t('forms.builder.defaultValueDescription') }}</FieldDescription>
        </Field>
      </CollapsibleContent>
    </Collapsible>
  </div>
</template>
