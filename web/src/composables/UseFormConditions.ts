import { computed, Ref } from "vue";
import type {
  FormField,
  FormStep,
  ConditionGroup,
  ConditionRule,
  ComparisonOperator,
  LogicalOperator,
  FieldConditions,
} from "@/services/forms.service";

export function useFormConditions(
  formData: Ref<any[]>,
  allSteps: Ref<FormStep[]>,
) {
  const stepTitleToIndexMap = computed(() => {
    const map = new Map<string, number>();
    allSteps.value.forEach((step, index) => {
      map.set(step.title, index);
    });
    return map;
  });

  const getFieldValue = (
    fieldName: string,
    stepTitle: string | undefined,
    currentStepIndex: number,
  ): any => {
    let stepIndex = currentStepIndex;

    if (stepTitle) {
      const targetStepIndex = stepTitleToIndexMap.value.get(stepTitle);
      if (targetStepIndex === undefined) {
        console.warn(
          `[Condition Evaluation] Step "${stepTitle}" not found in form steps. ` +
            `Available steps: ${Array.from(stepTitleToIndexMap.value.keys()).join(", ")}. ` +
            `This condition will always evaluate to false.`,
        );
        return undefined;
      }
      stepIndex = targetStepIndex;
    }

    const stepData = formData.value[stepIndex];
    if (!stepData) {
      return undefined;
    }

    return stepData[fieldName];
  };

  const evaluateRule = (
    rule: ConditionRule,
    currentStepIndex: number,
  ): boolean => {
    const fieldValue = getFieldValue(
      rule.sourceField,
      rule.sourceStep,
      currentStepIndex,
    );

    const operator = rule.operator as ComparisonOperator;

    switch (operator) {
      case "equals":
        return fieldValue === rule.value;

      case "notEquals":
        return fieldValue !== rule.value;

      case "isEmpty":
        return (
          fieldValue === null ||
          fieldValue === undefined ||
          fieldValue === "" ||
          (Array.isArray(fieldValue) && fieldValue.length === 0)
        );

      case "isNotEmpty":
        return (
          fieldValue !== null &&
          fieldValue !== undefined &&
          fieldValue !== "" &&
          !(Array.isArray(fieldValue) && fieldValue.length === 0)
        );

      case "in":
        if (!Array.isArray(rule.value)) {
          return false;
        }
        return rule.value.includes(fieldValue);

      case "notIn":
        if (!Array.isArray(rule.value)) {
          return false;
        }
        return !rule.value.includes(fieldValue);

      default:
        return false;
    }
  };

  const evaluateConditionGroup = (
    group: ConditionGroup,
    currentStepIndex: number,
  ): boolean => {
    if (!group.rules || group.rules.length === 0) {
      return true;
    }

    const results = group.rules.map((rule) =>
      evaluateRule(rule, currentStepIndex),
    );

    const operator = group.operator as LogicalOperator;

    if (operator === "AND") {
      return results.every((result) => result);
    } else if (operator === "OR") {
      return results.some((result) => result);
    }

    return false;
  };

  const evaluateConditions = (
    conditions: ConditionGroup[] | undefined,
    currentStepIndex: number,
  ): boolean => {
    if (!conditions || conditions.length === 0) {
      return true;
    }

    return conditions.some((group) =>
      evaluateConditionGroup(group, currentStepIndex),
    );
  };

  const isFieldVisible = (
    field: FormField,
    currentStepIndex: number,
  ): boolean => {
    const conditions = field.conditions as FieldConditions | undefined;
    if (!conditions || !conditions.visibility) {
      return true;
    }

    return evaluateConditions(conditions.visibility, currentStepIndex);
  };

  const isFieldRequired = (
    field: FormField,
    currentStepIndex: number,
  ): boolean => {
    const conditions = field.conditions as FieldConditions | undefined;

    const baseRequired = field.required;

    if (conditions && conditions.required) {
      return evaluateConditions(conditions.required, currentStepIndex);
    }

    return baseRequired;
  };

  const isFieldDisabled = (
    field: FormField,
    currentStepIndex: number,
  ): boolean => {
    const conditions = field.conditions as FieldConditions | undefined;
    if (!conditions || !conditions.disabled) {
      return false;
    }

    return evaluateConditions(conditions.disabled, currentStepIndex);
  };

  return {
    isFieldVisible,
    isFieldRequired,
    isFieldDisabled,
  };
}
