import type { Ref } from 'vue';
import type { ConditionGroup } from '../types';
import { ConditionOperator } from '../types';

export function useConditions(allValues: Ref<Record<string, unknown>>) {
  function evaluateCondition(condition: ConditionGroup | undefined): boolean {
    if (!condition || condition.rules.length === 0) return true;

    const results = condition.rules.map((rule) => {
      const value = allValues.value[rule.fieldId];

      switch (rule.operator) {
        case ConditionOperator.EQUALS:
          return value === rule.value;

        case ConditionOperator.NOT_EQUALS:
          return value !== rule.value;

        case ConditionOperator.EMPTY:
          if (value === undefined || value === null || value === '') return true;
          if (Array.isArray(value)) return value.length === 0;
          return false;

        case ConditionOperator.NOT_EMPTY:
          if (value === undefined || value === null || value === '') return false;
          if (Array.isArray(value)) return value.length > 0;
          return true;

        case ConditionOperator.GREATER_THAN: {
          const numValue = Number(value);
          const numRule = Number(rule.value);
          if (isNaN(numValue) || isNaN(numRule)) return false;
          return numValue > numRule;
        }

        case ConditionOperator.LESS_THAN: {
          const numValue = Number(value);
          const numRule = Number(rule.value);
          if (isNaN(numValue) || isNaN(numRule)) return false;
          return numValue < numRule;
        }

        case ConditionOperator.GREATER_OR_EQUAL: {
          const numValue = Number(value);
          const numRule = Number(rule.value);
          if (isNaN(numValue) || isNaN(numRule)) return false;
          return numValue >= numRule;
        }

        case ConditionOperator.LESS_OR_EQUAL: {
          const numValue = Number(value);
          const numRule = Number(rule.value);
          if (isNaN(numValue) || isNaN(numRule)) return false;
          return numValue <= numRule;
        }

        case ConditionOperator.CONTAINS:
          if (Array.isArray(value)) {
            return value.includes(rule.value);
          }
          if (typeof value === 'string' && typeof rule.value === 'string') {
            return value.includes(rule.value);
          }
          return false;

        case ConditionOperator.NOT_CONTAINS:
          if (Array.isArray(value)) {
            return !value.includes(rule.value);
          }
          if (typeof value === 'string' && typeof rule.value === 'string') {
            return !value.includes(rule.value);
          }
          return true;

        default:
          return true;
      }
    });

    return condition.logic === 'and' ? results.every((r) => r) : results.some((r) => r);
  }

  return { evaluateCondition };
}
