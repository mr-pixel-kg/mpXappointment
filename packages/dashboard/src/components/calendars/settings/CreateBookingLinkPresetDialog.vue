<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { Loader2, Lock, Unlock } from 'lucide-vue-next';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Switch } from '@/components/ui/switch';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { formsApi } from '@/api/forms.api';
import {
  FormFieldType,
  FIELD_TYPE_CONFIG,
  type FormField,
  type FormStep,
  type CreateBookingLinkPresetDto,
  type FieldOverride,
} from '@/types';

const { t } = useI18n();

const props = defineProps<{
  open: boolean;
  isLoading: boolean;
  organizationId: string;
  formId: string;
}>();

const emit = defineEmits<{
  'update:open': [value: boolean];
  submit: [dto: CreateBookingLinkPresetDto];
}>();

const LAYOUT_TYPES = new Set<FormFieldType>([
  FormFieldType.HEADING,
  FormFieldType.PARAGRAPH,
  FormFieldType.DIVIDER,
]);

const INPUT_TYPE_MAP: Partial<Record<FormFieldType, string>> = {
  [FormFieldType.TEXT]: 'text',
  [FormFieldType.EMAIL]: 'email',
  [FormFieldType.PHONE]: 'tel',
  [FormFieldType.NUMBER]: 'number',
  [FormFieldType.DATE]: 'date',
  [FormFieldType.TIME]: 'time',
  [FormFieldType.DATETIME]: 'datetime-local',
};

const SELECT_TYPES = new Set<FormFieldType>([
  FormFieldType.SELECT,
  FormFieldType.MULTISELECT,
  FormFieldType.RADIO,
]);

const label = ref('');
const description = ref('');
const expiresAt = ref('');
const maxUses = ref<number | undefined>(undefined);
const formFields = ref<FormField[]>([]);
const fieldSelected = ref<Record<string, boolean>>({});
const fieldLocked = ref<Record<string, boolean>>({});
const fieldValues = ref<Record<string, unknown>>({});
const schemaLoading = ref(false);

watch(
  () => props.open,
  (open) => {
    if (open) {
      resetForm();
      void loadFormSchema();
    }
  },
);

function resetForm() {
  label.value = '';
  description.value = '';
  expiresAt.value = '';
  maxUses.value = undefined;
  formFields.value = [];
  fieldSelected.value = {};
  fieldLocked.value = {};
  fieldValues.value = {};
}

async function loadFormSchema() {
  if (!props.organizationId || !props.formId) return;
  schemaLoading.value = true;
  try {
    const result = await formsApi.getSchema(props.organizationId, props.formId);
    if (result.schema) {
      const schema = result.schema as { steps?: FormStep[] };
      const fields: FormField[] = [];
      if (schema.steps && Array.isArray(schema.steps)) {
        for (const step of schema.steps) {
          if (step.fields && Array.isArray(step.fields)) {
            for (const field of step.fields as FormField[]) {
              if (!LAYOUT_TYPES.has(field.type)) {
                fields.push(field);
              }
            }
          }
        }
      }
      formFields.value = fields;
    }
  } catch {
    formFields.value = [];
  } finally {
    schemaLoading.value = false;
  }
}

function getDefaultValueForType(type: FormFieldType): unknown {
  if (type === FormFieldType.CHECKBOX) return false;
  if (type === FormFieldType.NUMBER || type === FormFieldType.RATING) return undefined;
  return '';
}

function handleFieldToggle(fieldId: string, field: FormField, checked: boolean) {
  fieldSelected.value[fieldId] = checked;
  if (!checked) {
    delete fieldLocked.value[fieldId];
    delete fieldValues.value[fieldId];
  } else {
    fieldLocked.value[fieldId] = false;
    fieldValues.value[fieldId] = getDefaultValueForType(field.type);
  }
}

function getFieldTypeLabel(type: FormFieldType): string {
  const config = FIELD_TYPE_CONFIG[type];
  return config ? t(config.labelKey) : type;
}

function isInputType(type: FormFieldType): boolean {
  return type in INPUT_TYPE_MAP;
}

function isSelectType(type: FormFieldType): boolean {
  return SELECT_TYPES.has(type);
}

function isTextareaType(type: FormFieldType): boolean {
  return type === FormFieldType.TEXTAREA;
}

function isCheckboxType(type: FormFieldType): boolean {
  return type === FormFieldType.CHECKBOX;
}

function isRatingType(type: FormFieldType): boolean {
  return type === FormFieldType.RATING;
}

const selectedCount = computed(() => {
  return Object.values(fieldSelected.value).filter(Boolean).length;
});

const canSubmit = computed(() => {
  return label.value.trim().length > 0 && selectedCount.value > 0 && !props.isLoading;
});

function handleSubmit() {
  const payload: FieldOverride[] = [];

  for (const field of formFields.value) {
    if (!fieldSelected.value[field.id]) continue;

    const override: FieldOverride = {
      fieldId: field.id,
      isLocked: fieldLocked.value[field.id] ?? false,
    };
    const val = fieldValues.value[field.id];
    if (val !== undefined && val !== '') {
      override.value = val;
    }
    payload.push(override);
  }

  const dto: CreateBookingLinkPresetDto = {
    label: label.value.trim(),
    payload,
  };

  if (description.value.trim()) {
    dto.description = description.value.trim();
  }

  if (expiresAt.value) {
    dto.expiresAt = new Date(expiresAt.value).toISOString();
  }

  if (maxUses.value && maxUses.value > 0) {
    dto.maxUses = maxUses.value;
  }

  emit('submit', dto);
}
</script>

<template>
  <Dialog
    :open="open"
    @update:open="(v) => emit('update:open', v)"
  >
    <DialogContent class="sm:max-w-lg">
      <DialogHeader>
        <DialogTitle>{{ t('calendars.settings.createPresetDialog.title') }}</DialogTitle>
        <DialogDescription>
          {{ t('calendars.settings.createPresetDialog.description') }}
        </DialogDescription>
      </DialogHeader>

      <div class="space-y-4 py-4">
        <div class="space-y-2">
          <Label for="preset-label">
            {{ t('calendars.settings.createPresetDialog.labelField') }}
          </Label>
          <Input
            id="preset-label"
            v-model="label"
            :placeholder="t('calendars.settings.createPresetDialog.labelPlaceholder')"
            :disabled="isLoading"
            maxlength="200"
          />
        </div>

        <div class="space-y-2">
          <Label for="preset-description">
            {{ t('calendars.settings.createPresetDialog.descriptionField') }}
          </Label>
          <Textarea
            id="preset-description"
            v-model="description"
            :placeholder="t('calendars.settings.createPresetDialog.descriptionPlaceholder')"
            :disabled="isLoading"
            rows="2"
            maxlength="500"
          />
        </div>

        <Separator />

        <div class="space-y-2">
          <Label>{{ t('calendars.settings.createPresetDialog.fieldOverrides') }}</Label>
          <p class="text-muted-foreground text-sm">
            {{ t('calendars.settings.createPresetDialog.fieldOverridesDescription') }}
          </p>

          <div
            v-if="formFields.length > 0"
            class="max-h-60 overflow-y-scroll border p-3"
          >
            <div class="space-y-3">
              <div
                v-for="field in formFields"
                :key="field.id"
                class="flex items-start gap-3"
              >
                <Checkbox
                  :id="`field-${field.id}`"
                  :model-value="fieldSelected[field.id] ?? false"
                  :disabled="isLoading"
                  class="mt-0.5"
                  @update:model-value="
                    (checked) => handleFieldToggle(field.id, field, checked as boolean)
                  "
                />
                <div class="min-w-0 flex-1 space-y-2">
                  <Label
                    :for="`field-${field.id}`"
                    class="flex items-center gap-2"
                  >
                    <span class="text-sm font-medium">{{ field.label }}</span>
                    <Badge
                      variant="outline"
                      class="text-xs"
                    >
                      {{ getFieldTypeLabel(field.type) }}
                    </Badge>
                  </Label>

                  <div
                    v-if="fieldSelected[field.id]"
                    class="flex items-center gap-2"
                  >
                    <Button
                      variant="ghost"
                      size="icon"
                      class="h-7 w-7 shrink-0"
                      :title="t('calendars.settings.createPresetDialog.lockField')"
                      @click="fieldLocked[field.id] = !fieldLocked[field.id]"
                    >
                      <Lock
                        v-if="fieldLocked[field.id]"
                        class="h-3.5 w-3.5"
                      />
                      <Unlock
                        v-else
                        class="text-muted-foreground h-3.5 w-3.5"
                      />
                    </Button>

                    <Input
                      v-if="isInputType(field.type)"
                      :model-value="String(fieldValues[field.id] ?? '')"
                      :type="INPUT_TYPE_MAP[field.type]"
                      :placeholder="
                        field.placeholder || t('calendars.settings.createPresetDialog.valueField')
                      "
                      :disabled="isLoading"
                      class="h-8 text-sm"
                      @update:model-value="(v) => (fieldValues[field.id] = v)"
                    />

                    <Textarea
                      v-else-if="isTextareaType(field.type)"
                      :model-value="String(fieldValues[field.id] ?? '')"
                      :placeholder="
                        field.placeholder || t('calendars.settings.createPresetDialog.valueField')
                      "
                      :disabled="isLoading"
                      rows="2"
                      class="text-sm"
                      @update:model-value="(v) => (fieldValues[field.id] = v)"
                    />

                    <Select
                      v-else-if="isSelectType(field.type)"
                      :model-value="String(fieldValues[field.id] ?? '')"
                      :disabled="isLoading"
                      @update:model-value="(v) => (fieldValues[field.id] = v)"
                    >
                      <SelectTrigger class="h-8 text-sm">
                        <SelectValue
                          :placeholder="
                            field.placeholder ||
                              t('calendars.settings.createPresetDialog.valueField')
                          "
                        />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem
                          v-for="option in field.options ?? []"
                          :key="option.value"
                          :value="option.value"
                        >
                          {{ option.label }}
                        </SelectItem>
                      </SelectContent>
                    </Select>

                    <div
                      v-else-if="isCheckboxType(field.type)"
                      class="flex items-center gap-2"
                    >
                      <Switch
                        :model-value="fieldValues[field.id] === true"
                        :disabled="isLoading"
                        @update:model-value="(v) => (fieldValues[field.id] = v)"
                      />
                      <span class="text-muted-foreground text-xs">
                        {{
                          fieldValues[field.id] === true
                            ? t('common.actions.yes')
                            : t('common.actions.no')
                        }}
                      </span>
                    </div>

                    <Input
                      v-else-if="isRatingType(field.type)"
                      :model-value="String(fieldValues[field.id] ?? '')"
                      type="number"
                      :min="field.rateMin ?? 1"
                      :max="field.rateMax ?? 5"
                      :placeholder="`${field.rateMin ?? 1}–${field.rateMax ?? 5}`"
                      :disabled="isLoading"
                      class="h-8 w-20 text-sm"
                      @update:model-value="(v) => (fieldValues[field.id] = Number(v))"
                    />

                    <Input
                      v-else
                      :model-value="String(fieldValues[field.id] ?? '')"
                      :placeholder="t('calendars.settings.createPresetDialog.valueField')"
                      :disabled="isLoading"
                      class="h-8 text-sm"
                      @update:model-value="(v) => (fieldValues[field.id] = v)"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div
            v-else-if="schemaLoading"
            class="text-muted-foreground flex h-20 items-center justify-center text-sm"
          >
            <Loader2 class="mr-2 h-4 w-4 animate-spin" />
            {{ t('common.status.loading') }}
          </div>

          <div
            v-else
            class="text-muted-foreground flex h-20 items-center justify-center text-sm"
          >
            {{ t('calendars.settings.createPresetDialog.noFields') }}
          </div>
        </div>

        <Separator />

        <div class="grid grid-cols-2 gap-4">
          <div class="space-y-2">
            <Label for="preset-expires">
              {{ t('calendars.settings.createPresetDialog.expiresAt') }}
            </Label>
            <Input
              id="preset-expires"
              v-model="expiresAt"
              type="date"
              :disabled="isLoading"
            />
            <p class="text-muted-foreground text-xs">
              {{ t('calendars.settings.createPresetDialog.expiresAtDescription') }}
            </p>
          </div>

          <div class="space-y-2">
            <Label for="preset-max-uses">
              {{ t('calendars.settings.createPresetDialog.maxUses') }}
            </Label>
            <Input
              id="preset-max-uses"
              v-model.number="maxUses"
              type="number"
              min="1"
              :placeholder="t('calendars.settings.createPresetDialog.maxUsesPlaceholder')"
              :disabled="isLoading"
            />
            <p class="text-muted-foreground text-xs">
              {{ t('calendars.settings.createPresetDialog.maxUsesDescription') }}
            </p>
          </div>
        </div>
      </div>

      <div class="flex justify-end gap-3">
        <Button
          variant="outline"
          :disabled="isLoading"
          @click="emit('update:open', false)"
        >
          {{ t('common.actions.cancel') }}
        </Button>
        <Button
          :disabled="!canSubmit"
          @click="handleSubmit"
        >
          <Loader2
            v-if="isLoading"
            class="mr-2 h-4 w-4 animate-spin"
          />
          {{ t('calendars.settings.createPresetDialog.submit') }}
        </Button>
      </div>
    </DialogContent>
  </Dialog>
</template>
