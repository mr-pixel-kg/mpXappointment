import { Injectable } from '@nestjs/common';
import { FormField } from '../entities/form-field.entity';
import {
  ComparisonOperator,
  LogicalOperator,
  ConditionRuleDto,
  ConditionGroupDto,
} from '../dto/field-condition.dto';

@Injectable()
export class FormConditionService {
  private getFieldValue(
    fieldName: string,
    stepName: string | undefined,
    currentStepIndex: number,
    formData: any[],
    stepNameToIndexMap: Map<string, number>,
  ): any {
    let stepIndex = currentStepIndex;

    if (stepName) {
      const targetStepIndex = stepNameToIndexMap.get(stepName);
      if (targetStepIndex === undefined) {
        return undefined;
      }
      stepIndex = targetStepIndex;
    }

    const stepData = formData[stepIndex];
    if (!stepData) {
      return undefined;
    }

    return stepData[fieldName];
  }

  private evaluateRule(
    rule: ConditionRuleDto,
    currentStepIndex: number,
    formData: any[],
    stepNameToIndexMap: Map<string, number>,
  ): boolean {
    const fieldValue = this.getFieldValue(
      rule.sourceField,
      rule.sourceStep,
      currentStepIndex,
      formData,
      stepNameToIndexMap,
    );

    switch (rule.operator) {
      case ComparisonOperator.EQUALS:
        return fieldValue === rule.value;

      case ComparisonOperator.NOT_EQUALS:
        return fieldValue !== rule.value;

      case ComparisonOperator.IS_EMPTY:
        return (
          fieldValue === null ||
          fieldValue === undefined ||
          fieldValue === '' ||
          (Array.isArray(fieldValue) && fieldValue.length === 0)
        );

      case ComparisonOperator.IS_NOT_EMPTY:
        return (
          fieldValue !== null &&
          fieldValue !== undefined &&
          fieldValue !== '' &&
          !(Array.isArray(fieldValue) && fieldValue.length === 0)
        );

      case ComparisonOperator.IN:
        return Array.isArray(rule.value) && rule.value.includes(fieldValue);

      case ComparisonOperator.NOT_IN:
        return Array.isArray(rule.value) && !rule.value.includes(fieldValue);

      default:
        return false;
    }
  }

  private evaluateConditionGroup(
    group: ConditionGroupDto,
    currentStepIndex: number,
    formData: any[],
    stepNameToIndexMap: Map<string, number>,
  ): boolean {
    if (!group.rules || group.rules.length === 0) {
      return true;
    }

    const results = group.rules.map((rule) =>
      this.evaluateRule(rule, currentStepIndex, formData, stepNameToIndexMap),
    );

    return group.operator === LogicalOperator.AND
      ? results.every((result) => result === true)
      : results.some((result) => result === true);
  }

  private evaluateConditions(
    conditions: ConditionGroupDto[] | undefined,
    currentStepIndex: number,
    formData: any[],
    stepNameToIndexMap: Map<string, number>,
  ): boolean {
    if (!conditions || conditions.length === 0) {
      return true;
    }

    return conditions.some((group) =>
      this.evaluateConditionGroup(
        group,
        currentStepIndex,
        formData,
        stepNameToIndexMap,
      ),
    );
  }

  public isVisible(
    field: FormField,
    currentStepIndex: number,
    formData: any[],
    stepNameToIndexMap: Map<string, number>,
  ): boolean {
    if (!field.conditions?.visibility) {
      return true;
    }

    return this.evaluateConditions(
      field.conditions.visibility,
      currentStepIndex,
      formData,
      stepNameToIndexMap,
    );
  }

  public isRequired(
    field: FormField,
    currentStepIndex: number,
    formData: any[],
    stepNameToIndexMap: Map<string, number>,
  ): boolean {
    if (field.conditions?.required) {
      return this.evaluateConditions(
        field.conditions.required,
        currentStepIndex,
        formData,
        stepNameToIndexMap,
      );
    }

    return field.required;
  }

  public isDisabled(
    field: FormField,
    currentStepIndex: number,
    formData: any[],
    stepNameToIndexMap: Map<string, number>,
  ): boolean {
    if (!field.conditions?.disabled) {
      return false;
    }

    return this.evaluateConditions(
      field.conditions.disabled,
      currentStepIndex,
      formData,
      stepNameToIndexMap,
    );
  }
}
