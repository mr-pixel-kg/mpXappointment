import { FormFieldType, CommonFormStepName } from "@/services/calendar.service";

export type ReadonlyConfig =
  | boolean
  | {
      [key: string]: boolean | ReadonlyConfig;
    };

interface FieldReadonlyDefinition {
  fieldName: string;
  fieldType?: FormFieldType;
  readonly: ReadonlyConfig;
}

interface StepReadonlyDefinition {
  stepName: string | CommonFormStepName;
  fields: FieldReadonlyDefinition[];
}

export const readonlyDefinitions: StepReadonlyDefinition[] = [
  {
    stepName: CommonFormStepName.DateTimePicker,
    fields: [
      {
        fieldName: "date",
        readonly: true,
      },
      {
        fieldName: "startTime",
        readonly: {
          name: true,
          label: false,
          type: true,
          settings: false,
          validation: true,
        },
      },
      {
        fieldName: "endTime",
        readonly: {
          name: true,
          label: false,
          type: true,
          settings: false,
          validation: true,
        },
      },
      {
        fieldName: "duration",
        readonly: {
          name: true,
          label: false,
          type: true,
          settings: false,
          validation: true,
        },
      },
    ],
  },
  {
    stepName: CommonFormStepName.PersonalInformation,
    fields: [
      {
        fieldName: "firstName",
        readonly: false,
      },
      {
        fieldName: "lastName",
        readonly: false,
      },
      {
        fieldName: "email",
        readonly: false,
      },
      {
        fieldName: "phone",
        readonly: false,
      },
    ],
  },
];

export function getFieldReadonlyConfig(
  stepName: string | CommonFormStepName,
  fieldName: string,
): ReadonlyConfig | undefined {
  const stepDefinition = readonlyDefinitions.find(
    (def) => def.stepName === stepName,
  );

  if (!stepDefinition) {
    return undefined;
  }

  const fieldDefinition = stepDefinition.fields.find(
    (field) => field.fieldName === fieldName,
  );

  return fieldDefinition?.readonly;
}

export function isFieldPropertyReadonly(
  stepName: string | CommonFormStepName,
  fieldName: string,
  propertyPath?: string,
): boolean {
  const readonly = getFieldReadonlyConfig(stepName, fieldName);

  if (!readonly || !propertyPath) {
    return typeof readonly === "boolean" ? readonly : false;
  }

  const pathParts = propertyPath.split(".");
  let current: any = readonly;

  for (const part of pathParts) {
    if (typeof current === "boolean") {
      return current;
    }
    if (current && typeof current === "object" && part in current) {
      current = current[part];
    } else {
      return false;
    }
  }

  return typeof current === "boolean" ? current : false;
}

export function isFieldReadonly(
  stepName: string | CommonFormStepName,
  fieldName: string,
): boolean {
  const readonly = getFieldReadonlyConfig(stepName, fieldName);
  return typeof readonly === "boolean" ? readonly : false;
}
