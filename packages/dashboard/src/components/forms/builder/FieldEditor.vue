<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { X } from 'lucide-vue-next';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Field, FieldLabel, FieldDescription } from '@/components/ui/field';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import FieldEditorOptions from './FieldEditorOptions.vue';
import FieldEditorValidation from './FieldEditorValidation.vue';
import FieldEditorConditions from './FieldEditorConditions.vue';
import { FIELD_TYPE_CONFIG, FormFieldType, RatingType, type FormField } from '@/types';

const props = defineProps<{
  field: FormField;
  allFields: FormField[];
}>();

const emit = defineEmits<{
  update: [field: FormField];
  close: [];
}>();

const { t } = useI18n();

const config = computed(() => FIELD_TYPE_CONFIG[props.field.type]);

const showOptions = computed(() => config.value.hasOptions);
const showValidation = computed(() => config.value.hasValidation);
const showPlaceholder = computed(() => config.value.hasPlaceholder);
const isLayoutElement = computed(() => config.value.isLayoutElement);
const isRating = computed(() => props.field.type === FormFieldType.RATING);
const HEADING_PARAGRAPH_TYPES: FormFieldType[] = [FormFieldType.HEADING, FormFieldType.PARAGRAPH];
const isHeadingOrParagraph = computed(() => HEADING_PARAGRAPH_TYPES.includes(props.field.type));

const availableFieldsForCondition = computed(() =>
  props.allFields.filter((f) => f.id !== props.field.id),
);

function updateField(updates: Partial<FormField>) {
  emit('update', { ...props.field, ...updates });
}
</script>

<template>
  <div class="space-y-4">
    <div class="flex items-center justify-between">
      <div class="flex items-center gap-2">
        <Badge variant="secondary">
          {{ t(config.labelKey) }}
        </Badge>
        <span class="text-muted-foreground text-xs">{{ t('forms.builder.fieldConfig') }}</span>
      </div>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        class="h-6 w-6"
        @click="emit('close')"
      >
        <X class="h-4 w-4" />
      </Button>
    </div>

    <Separator />

    <Collapsible default-open>
      <CollapsibleTrigger class="flex w-full items-center justify-between py-2 text-sm font-medium">
        {{ t('forms.builder.generalSettings') }}
      </CollapsibleTrigger>
      <CollapsibleContent class="space-y-4 pt-2">
        <Field v-if="!isLayoutElement">
          <FieldLabel>{{ t('forms.builder.fieldLabel') }}</FieldLabel>
          <Input
            :model-value="field.label"
            :placeholder="t('forms.builder.fieldLabelPlaceholder')"
            @update:model-value="updateField({ label: $event as string })"
          />
        </Field>

        <Field v-if="isHeadingOrParagraph">
          <FieldLabel>{{ t('forms.builder.fieldContent') }}</FieldLabel>
          <Textarea
            :model-value="field.content || ''"
            :placeholder="t('forms.builder.fieldContentPlaceholder')"
            rows="3"
            @update:model-value="updateField({ content: $event as string })"
          />
        </Field>

        <Field v-if="!isLayoutElement">
          <FieldLabel>{{ t('forms.builder.fieldDescription') }}</FieldLabel>
          <Textarea
            :model-value="field.description || ''"
            :placeholder="t('forms.builder.fieldDescriptionPlaceholder')"
            rows="2"
            @update:model-value="updateField({ description: $event as string })"
          />
          <FieldDescription>{{ t('forms.builder.fieldDescriptionHelp') }}</FieldDescription>
        </Field>

        <Field v-if="showPlaceholder">
          <FieldLabel>{{ t('forms.builder.fieldPlaceholder') }}</FieldLabel>
          <Input
            :model-value="field.placeholder || ''"
            :placeholder="t('forms.builder.fieldPlaceholderPlaceholder')"
            @update:model-value="updateField({ placeholder: $event as string })"
          />
        </Field>

        <template v-if="isRating">
          <div class="grid grid-cols-2 gap-4">
            <Field>
              <FieldLabel>{{ t('forms.builder.ratingMin') }}</FieldLabel>
              <Input
                type="number"
                :model-value="field.rateMin ?? 1"
                min="0"
                max="10"
                @update:model-value="updateField({ rateMin: Number($event) })"
              />
            </Field>
            <Field>
              <FieldLabel>{{ t('forms.builder.ratingMax') }}</FieldLabel>
              <Input
                type="number"
                :model-value="field.rateMax ?? 5"
                min="1"
                max="10"
                @update:model-value="updateField({ rateMax: Number($event) })"
              />
            </Field>
          </div>
          <Field>
            <FieldLabel>{{ t('forms.builder.ratingType') }}</FieldLabel>
            <Select
              :model-value="field.rateType ?? RatingType.STARS"
              @update:model-value="
                updateField({ rateType: $event as (typeof RatingType)[keyof typeof RatingType] })
              "
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem :value="RatingType.STARS">
                  {{ t('forms.builder.ratingTypes.stars') }}
                </SelectItem>
                <SelectItem :value="RatingType.NUMBERS">
                  {{ t('forms.builder.ratingTypes.numbers') }}
                </SelectItem>
                <SelectItem :value="RatingType.SMILEYS">
                  {{ t('forms.builder.ratingTypes.smileys') }}
                </SelectItem>
              </SelectContent>
            </Select>
          </Field>
        </template>

        <Field
          v-if="!isLayoutElement"
          orientation="horizontal"
          class="items-center justify-between"
        >
          <div>
            <FieldLabel>{{ t('forms.builder.fieldRequired') }}</FieldLabel>
            <FieldDescription>{{ t('forms.builder.fieldRequiredDescription') }}</FieldDescription>
          </div>
          <Switch
            :model-value="field.required ?? false"
            @update:model-value="updateField({ required: $event })"
          />
        </Field>
      </CollapsibleContent>
    </Collapsible>

    <template v-if="showOptions">
      <Separator />
      <Collapsible default-open>
        <CollapsibleTrigger
          class="flex w-full items-center justify-between py-2 text-sm font-medium"
        >
          {{ t('forms.builder.optionsSection') }}
        </CollapsibleTrigger>
        <CollapsibleContent class="pt-2">
          <FieldEditorOptions
            :options="field.options || []"
            :columns="field.columns"
            :allow-other="field.allowOther"
            @update:options="updateField({ options: $event })"
            @update:columns="updateField({ columns: $event })"
            @update:allow-other="updateField({ allowOther: $event })"
          />
        </CollapsibleContent>
      </Collapsible>
    </template>

    <template v-if="showValidation">
      <Separator />
      <Collapsible>
        <CollapsibleTrigger
          class="flex w-full items-center justify-between py-2 text-sm font-medium"
        >
          {{ t('forms.builder.validationSection') }}
        </CollapsibleTrigger>
        <CollapsibleContent class="pt-2">
          <FieldEditorValidation
            :validation="field.validation"
            :field-type="field.type"
            @update="updateField({ validation: $event })"
          />
        </CollapsibleContent>
      </Collapsible>
    </template>

    <template v-if="!isLayoutElement && availableFieldsForCondition.length > 0">
      <Separator />
      <Collapsible>
        <CollapsibleTrigger
          class="flex w-full items-center justify-between py-2 text-sm font-medium"
        >
          {{ t('forms.builder.conditionsSection') }}
        </CollapsibleTrigger>
        <CollapsibleContent class="pt-2">
          <FieldEditorConditions
            :visible-if="field.visibleIf"
            :required-if="field.requiredIf"
            :available-fields="availableFieldsForCondition"
            @update:visible-if="updateField({ visibleIf: $event })"
            @update:required-if="updateField({ requiredIf: $event })"
          />
        </CollapsibleContent>
      </Collapsible>
    </template>
  </div>
</template>
