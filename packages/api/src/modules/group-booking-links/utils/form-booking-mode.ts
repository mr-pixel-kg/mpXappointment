import type { FormSchema, FormStep } from '../../forms/schema-validation/form-schema.types';

export const DATE_TIME_SELECT_TEMPLATE = 'DateTimeSelect';
export const DATE_RANGE_SELECT_TEMPLATE = 'DateRangeSelect';
export const DEFAULT_SLOT_DURATIONS = [15, 30, 45, 60, 90, 120];

function templateSteps(schema: FormSchema | null | undefined, templateType: string): FormStep[] {
  return (schema?.steps ?? []).filter(
    (step) => step.type === 'template' && step.templateType === templateType,
  );
}

export function isTimedBookingForm(schema: FormSchema | null | undefined): boolean {
  return (
    templateSteps(schema, DATE_TIME_SELECT_TEMPLATE).length > 0 &&
    templateSteps(schema, DATE_RANGE_SELECT_TEMPLATE).length === 0
  );
}

export function resolveAllowedDurations(schema: FormSchema | null | undefined): number[] {
  const step = templateSteps(schema, DATE_TIME_SELECT_TEMPLATE)[0];
  const durationField = step?.fields?.find((field) => field.id === 'duration');
  const fromOptions = (durationField?.options ?? [])
    .map((option) => Number(option.value))
    .filter((value) => Number.isInteger(value) && value > 0);

  if (fromOptions.length > 0) {
    return [...new Set(fromOptions)].sort((a, b) => a - b);
  }

  return [...DEFAULT_SLOT_DURATIONS];
}
