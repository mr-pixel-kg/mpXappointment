import apiClient from "./client.ts";

export enum FieldType {
  TEXT = "text",
  TEXTAREA = "textarea",
  NUMBER = "number",
  EMAIL = "email",
  PASSWORD = "password",
  DATE = "date",
  TIME = "time",
  DATETIME = "datetime",
  DROPDOWN = "dropdown",
  RADIO = "radio",
  CHECKBOX = "checkbox",
  FILE = "file",
  COLOR = "color",
}

export enum StepType {
  DYNAMIC = "dynamic",
  TEMPLATE = "template",
}

export enum FormTemplate {
  DATE_TIME_PICKER = "DateTimePicker",
  PERSONAL_INFORMATION = "PersonalInformation",
  ATTENDEE_MANAGEMENT = "AttendeeManagement",
}

export enum SubmissionStatus {
  PENDING = "pending",
  PROCESSED = "processed",
  FAILED = "failed",
}

export enum ValueSourceType {
  STRING_ARRAY = "stringArray",
  NUMBER_ARRAY = "numberArray",
  LABEL_VALUE_ARRAY = "labelValueArray",
}

export interface StringArrayValueSource {
  type: ValueSourceType.STRING_ARRAY;
  values: string[];
}

export interface NumberArrayValueSource {
  type: ValueSourceType.NUMBER_ARRAY;
  values: number[];
}

export interface LabelValuePair {
  label: string;
  value: string;
}

export interface LabelValueArrayValueSource {
  type: ValueSourceType.LABEL_VALUE_ARRAY;
  values: LabelValuePair[];
}

export type ValueSource =
  | StringArrayValueSource
  | NumberArrayValueSource
  | LabelValueArrayValueSource;


export interface Field {
  fieldId: string;
  label: string;
  type: FieldType;
  placeholder?: string;
  tooltip?: string;
  ariaLabel?: string;
  description?: string;
  required?: boolean;
  valueSource?: ValueSource;
}

export interface Step {
  stepId: string;
  title: string;
  description?: string;
  stepName?: string;
  type: StepType;
  templateName?: FormTemplate;
  templateConfig?: Record<string, any>;
  fields: Field[];
}

export interface FormDefinition {
  formId: string;
  title: string;
  description?: string;
  steps: Step[];
}

export interface Form {
  id: string;
  formId: string;
  definition: FormDefinition;
  organization: {
    id: string;
    name: string;
  };
  createdAt: string;
  updatedAt: string;
}

export interface FormSubmission {
  id: string;
  formId: string;
  values: Record<string, any>;
  status: SubmissionStatus;
  submittedAt: string;
  processedAt?: string;
  metadata: {
    ip?: string;
    userAgent?: string;
  };
}

export interface CreateFormRequest {
  formId: string;
  title: string;
  description?: string;
  steps: Step[];
}

export interface UpdateFormRequest {
  formId: string;
  title: string;
  description?: string;
  steps: Step[];
}

export interface DuplicateFormRequest {
  newFormId: string;
  newTitle?: string;
}

export interface FormSubmissionRequest {
  formId: string;
  values: Record<string, any>;
}

export interface FormSubmissionResponse {
  submissionId: string;
  status: SubmissionStatus;
  message: string;
  redirectUrl?: string;
}

export interface FormStats {
  total: number;
  pending: number;
  processed: number;
  failed: number;
}

export interface DateTimePickerConfig {
  minDate?: string;
  maxDate?: string;
  timeIntervalMinutes?: number;
  allowPastDates?: boolean;
  workingHours?: {
    start: string;
    end: string;
  };
  excludedDates?: string[];
}

export interface PersonalInformationConfig {
  requirePhone?: boolean;
  allowCompanyField?: boolean;
  allowTitleField?: boolean;
  customLabels?: {
    firstName?: string;
    lastName?: string;
    email?: string;
    phone?: string;
    company?: string;
    title?: string;
  };
  validationRules?: {
    firstNameMaxLength?: number;
    lastNameMaxLength?: number;
    phoneRequired?: boolean;
  };
}

export interface AttendeeManagementConfig {
  maxAttendees?: number;
  requireAdditionalAttendees?: boolean;
  showMainContactLabel?: boolean;
  allowPhoneField?: boolean;
  customLabels?: {
    title?: string;
    description?: string;
    addButtonText?: string;
    mainContactLabel?: string;
    noAttendeesMessage?: string;
  };
  validationRules?: {
    firstNameMaxLength?: number;
    lastNameMaxLength?: number;
  };
}

export type TemplateConfig =
  | DateTimePickerConfig
  | PersonalInformationConfig
  | AttendeeManagementConfig
  | Record<string, any>;

const FormsService = {
  async create(
    organizationId: string,
    formDefinition: CreateFormRequest,
  ): Promise<Form> {
    try {
      const response = await apiClient.post<Form>(
        `/organizations/${organizationId}/forms`,
        formDefinition,
      );
      return response.data;
    } catch (error: any) {
      throw formatApiError(error);
    }
  },

  async getAll(organizationId: string): Promise<Form[]> {
    try {
      const response = await apiClient.get<Form[]>(
        `/organizations/${organizationId}/forms`,
      );
      return response.data;
    } catch (error: any) {
      throw formatApiError(error);
    }
  },

  async getById(
    organizationId: string,
    formId: string,
  ): Promise<FormDefinition> {
    try {
      const response = await apiClient.get<FormDefinition>(
        `/organizations/${organizationId}/forms/${formId}`,
      );
      return response.data;
    } catch (error: any) {
      throw formatApiError(error);
    }
  },

  async update(
    organizationId: string,
    formId: string,
    formDefinition: UpdateFormRequest,
  ): Promise<Form> {
    try {
      const response = await apiClient.put<Form>(
        `/organizations/${organizationId}/forms/${formId}`,
        formDefinition,
      );
      return response.data;
    } catch (error: any) {
      throw formatApiError(error);
    }
  },

  async delete(organizationId: string, formId: string): Promise<void> {
    try {
      await apiClient.delete(
        `/organizations/${organizationId}/forms/${formId}`,
      );
    } catch (error: any) {
      throw formatApiError(error);
    }
  },

  async duplicate(
    organizationId: string,
    formId: string,
    duplicateRequest: DuplicateFormRequest,
  ): Promise<Form> {
    try {
      const response = await apiClient.post<Form>(
        `/organizations/${organizationId}/forms/${formId}/duplicate`,
        duplicateRequest,
      );
      return response.data;
    } catch (error: any) {
      throw formatApiError(error);
    }
  },

  async submitForm(
    organizationId: string,
    formId: string,
    submission: FormSubmissionRequest,
  ): Promise<FormSubmissionResponse> {
    try {
      const response = await apiClient.post<FormSubmissionResponse>(
        `/organizations/${organizationId}/forms/${formId}/submit`,
        submission,
      );
      return response.data;
    } catch (error: any) {
      throw formatApiError(error);
    }
  },

  async getSubmissions(
    organizationId: string,
    formId: string,
  ): Promise<FormSubmission[]> {
    try {
      const response = await apiClient.get<FormSubmission[]>(
        `/organizations/${organizationId}/forms/${formId}/submissions`,
      );
      return response.data;
    } catch (error: any) {
      throw formatApiError(error);
    }
  },

  async getStats(organizationId: string, formId: string): Promise<FormStats> {
    try {
      const response = await apiClient.get<FormStats>(
        `/organizations/${organizationId}/forms/${formId}/stats`,
      );
      return response.data;
    } catch (error: any) {
      throw formatApiError(error);
    }
  },

  createEmptyForm(formId: string, title: string): FormDefinition {
    return {
      formId,
      title,
      description: "",
      steps: [],
    };
  },

  createEmptyStep(stepId: string, title: string): Step {
    return {
      stepId,
      title,
      description: "",
      type: StepType.DYNAMIC,
      fields: [],
    };
  },

  createTemplateStep(
    stepId: string,
    title: string,
    templateName: FormTemplate,
    config?: TemplateConfig,
  ): Step {
    return {
      stepId,
      title,
      type: StepType.TEMPLATE,
      templateName,
      templateConfig: config || {},
      fields: [],
    };
  },

  createEmptyField(fieldId: string, label: string, type: FieldType): Field {
    return {
      fieldId,
      label,
      type,
      required: false,
    };
  },

  validateFormDefinition(form: FormDefinition): {
    isValid: boolean;
    errors: string[];
  } {
    const errors: string[] = [];

    if (!form.formId?.trim()) {
      errors.push("Form ID is required");
    }

    if (!form.title?.trim()) {
      errors.push("Form title is required");
    }


    form.steps.forEach((step, stepIndex) => {
      if (!step.stepId?.trim()) {
        errors.push(`Step ${stepIndex + 1}: Step ID is required`);
      }

      if (!step.title?.trim()) {
        errors.push(`Step ${stepIndex + 1}: Step title is required`);
      }

      if (step.type === StepType.TEMPLATE && !step.templateName) {
        errors.push(
          `Step ${stepIndex + 1}: Template name is required for template steps`,
        );
      }

      step.fields.forEach((field, fieldIndex) => {
        if (!field.fieldId?.trim()) {
          errors.push(
            `Step ${stepIndex + 1}, Field ${fieldIndex + 1}: Field ID is required`,
          );
        }

        if (!field.label?.trim()) {
          errors.push(
            `Step ${stepIndex + 1}, Field ${fieldIndex + 1}: Field label is required`,
          );
        }

        if (field.type === FieldType.DROPDOWN && !field.valueSource) {
          errors.push(
            `Step ${stepIndex + 1}, Field ${fieldIndex + 1}: Value source is required for dropdown fields`,
          );
        }
      });
    });

    return {
      isValid: errors.length === 0,
      errors,
    };
  },

  getFieldTypeLabel(type: FieldType): string {
    const labels: Record<FieldType, string> = {
      [FieldType.TEXT]: "Text",
      [FieldType.TEXTAREA]: "Textarea",
      [FieldType.NUMBER]: "Number",
      [FieldType.EMAIL]: "Email",
      [FieldType.PASSWORD]: "Password",
      [FieldType.DATE]: "Date",
      [FieldType.TIME]: "Time",
      [FieldType.DATETIME]: "Date & Time",
      [FieldType.DROPDOWN]: "Dropdown",
      [FieldType.RADIO]: "Radio Buttons",
      [FieldType.CHECKBOX]: "Checkbox",
      [FieldType.FILE]: "File Upload",
      [FieldType.COLOR]: "Color Picker",
    };
    return labels[type] || type;
  },

  getTemplateLabel(template: FormTemplate): string {
    const labels: Record<FormTemplate, string> = {
      [FormTemplate.DATE_TIME_PICKER]: "Date & Time Picker",
      [FormTemplate.PERSONAL_INFORMATION]: "Personal Information",
      [FormTemplate.ATTENDEE_MANAGEMENT]: "Attendee Management",
    };
    return labels[template] || template;
  },
};

function formatApiError(error: any): Error {
  const message =
    error?.response?.data?.message ||
    error?.message ||
    "An unexpected error occurred";
  return new Error(message);
}

export default FormsService;
