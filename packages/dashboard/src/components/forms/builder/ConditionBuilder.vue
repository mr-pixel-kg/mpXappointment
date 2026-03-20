<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { Plus, X } from 'lucide-vue-next';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  ConditionOperator,
  ConditionLogic,
  CONDITION_OPERATOR_CONFIG,
  type ConditionGroup,
  type ConditionRule,
  type FormField,
} from '@/types';

const props = defineProps<{
  condition?: ConditionGroup;
  availableFields: FormField[];
}>();

const emit = defineEmits<{
  update: [condition: ConditionGroup | undefined];
}>();

const { t } = useI18n();

const rules = computed(() => props.condition?.rules || []);
const logic = computed(() => props.condition?.logic || ConditionLogic.AND);

function getValidOperators(fieldId: string): ConditionOperator[] {
  const field = props.availableFields.find((f) => f.id === fieldId);
  if (!field) return Object.values(ConditionOperator);

  return Object.values(ConditionOperator).filter((op) => {
    const config = CONDITION_OPERATOR_CONFIG[op];
    if (config.supportedFieldTypes === 'all') return true;
    return config.supportedFieldTypes.includes(field.type);
  });
}

function operatorRequiresValue(operator: ConditionOperator): boolean {
  return CONDITION_OPERATOR_CONFIG[operator].requiresValue;
}

function getFieldOptions(fieldId: string) {
  const field = props.availableFields.find((f) => f.id === fieldId);
  return field?.options || [];
}

function addRule() {
  const firstField = props.availableFields[0];
  if (!firstField) return;

  const newRule: ConditionRule = {
    fieldId: firstField.id,
    operator: ConditionOperator.EQUALS,
    value: '',
  };

  const newRules = [...rules.value, newRule];
  emit('update', { logic: logic.value, rules: newRules });
}

function updateRule(index: number, updates: Partial<ConditionRule>) {
  const newRules = [...rules.value];
  const existingRule = newRules[index];
  if (existingRule) {
    newRules[index] = { ...existingRule, ...updates } as ConditionRule;
  }
  emit('update', { logic: logic.value, rules: newRules });
}

function removeRule(index: number) {
  const newRules = rules.value.filter((_, i) => i !== index);
  if (newRules.length === 0) {
    emit('update', undefined);
  } else {
    emit('update', { logic: logic.value, rules: newRules });
  }
}

function toggleLogic() {
  const newLogic = logic.value === ConditionLogic.AND ? ConditionLogic.OR : ConditionLogic.AND;
  emit('update', { logic: newLogic, rules: rules.value });
}

function clearAll() {
  emit('update', undefined);
}
</script>

<template>
  <div class="space-y-2">
    <div
      v-if="rules.length > 0"
      class="space-y-2"
    >
      <div
        v-for="(rule, index) in rules"
        :key="index"
        class="bg-muted/50 flex items-center gap-2 rounded-md p-2"
      >
        <Badge
          v-if="index > 0"
          variant="outline"
          class="shrink-0 cursor-pointer"
          @click="toggleLogic"
        >
          {{
            logic === ConditionLogic.AND
              ? t('forms.builder.conditions.and')
              : t('forms.builder.conditions.or')
          }}
        </Badge>

        <Select
          :model-value="rule.fieldId"
          @update:model-value="updateRule(index, { fieldId: $event as string, value: '' })"
        >
          <SelectTrigger class="w-[140px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem
              v-for="field in availableFields"
              :key="field.id"
              :value="field.id"
            >
              {{ field.label || t('forms.builder.untitledField') }}
            </SelectItem>
          </SelectContent>
        </Select>

        <Select
          :model-value="rule.operator"
          @update:model-value="updateRule(index, { operator: $event as ConditionOperator })"
        >
          <SelectTrigger class="w-[120px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem
              v-for="op in getValidOperators(rule.fieldId)"
              :key="op"
              :value="op"
            >
              {{ t(CONDITION_OPERATOR_CONFIG[op].labelKey) }}
            </SelectItem>
          </SelectContent>
        </Select>

        <template v-if="operatorRequiresValue(rule.operator)">
          <Select
            v-if="getFieldOptions(rule.fieldId).length > 0"
            :model-value="String(rule.value ?? '')"
            @update:model-value="updateRule(index, { value: $event as string })"
          >
            <SelectTrigger class="w-[120px]">
              <SelectValue :placeholder="t('forms.builder.conditions.selectValue')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem
                v-for="option in getFieldOptions(rule.fieldId)"
                :key="option.value"
                :value="option.value"
              >
                {{ option.label || option.value }}
              </SelectItem>
            </SelectContent>
          </Select>
          <Input
            v-else
            :model-value="String(rule.value ?? '')"
            :placeholder="t('forms.builder.conditions.enterValue')"
            class="w-[120px]"
            @update:model-value="updateRule(index, { value: $event })"
          />
        </template>

        <Button
          type="button"
          variant="ghost"
          size="icon"
          class="h-8 w-8 shrink-0"
          @click="removeRule(index)"
        >
          <X class="h-4 w-4" />
        </Button>
      </div>
    </div>

    <div class="flex gap-2">
      <Button
        type="button"
        variant="outline"
        size="sm"
        :disabled="availableFields.length === 0"
        @click="addRule"
      >
        <Plus class="mr-2 h-4 w-4" />
        {{ t('forms.builder.conditions.addCondition') }}
      </Button>
      <Button
        v-if="rules.length > 0"
        type="button"
        variant="ghost"
        size="sm"
        @click="clearAll"
      >
        {{ t('forms.builder.conditions.clearAll') }}
      </Button>
    </div>
  </div>
</template>
