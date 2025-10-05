import apiClient from "./client.ts";

// Backend-aligned enums (matching exactly)
export enum FieldType {
  TEXT = "text",
  TEXTAREA = "textarea",
  NUMBER = "number",
  EMAIL = "email",
  PASSWORD = "password",
  DATE = "date",
  TIME = "time",
  DATETIME = "datetime",
  SELECT = "select",
  RADIO = "radio",
  CHECKBOX = "checkbox",
  SWITCH = "switch",
}

export enum StepTemplateType {
  DATE_TIME_SELECT = "dateTimeSelect",
  CONTACT_INFO = "contactInfo",
}

export enum SubmissionStatus {
  SUBMITTED = "submitted",
  COMPLETED = "completed",
  FAILED = "failed",
}

// Backend-aligned interfaces
export interface FormSettings {
  submitButtonText?: string;
  successMessage?: string;
  theme?: FormTheme;
}

export interface FormTheme {
  background?: string;
  primaryColor?: string;
  borderRadius?: string;
  fontFamily?: string;
}

export interface FieldOptions {
  label: string;
  value: string | number | boolean;
}

// Entity interfaces (from backend responses)
export interface FormField {
  id: string;
  stepId: string;
  fieldOrder: number;
  name: string;
  label: string;
  description: string;
  placeholder?: string;
  type: FieldType;
  required: boolean;
  options?: FieldOptions[] | string[];
  defaultValue?: any;
  createdAt: string;
  updatedAt: string;
}

export interface FormStep {
  id: string;
  formId: string;
  stepOrder: number;
  title: string;
  description?: string;
  template?: StepTemplateType;
  config?: Record<string, any>;
  fields: FormField[];
  createdAt: string;
  updatedAt: string;
}

export interface Form {
  id: string;
  name: string;
  description?: string;
  settings?: FormSettings;
  tags?: string[];
  isActive: boolean;
  isPublished: boolean;
  organizationId: string;
  steps: FormStep[];
  createdAt: string;
  updatedAt: string;
}

// DTO interfaces (for API calls - no database fields)
export interface FormFieldDto {
  name: string;
  label: string;
  type: FieldType;
  required?: boolean;
  options?: FieldOptions[] | string[];
  defaultValue?: any;
}

export interface FormStepDto {
  title: string;
  description?: string;
  template?: StepTemplateType;
  config?: Record<string, any>;
  fields?: FormFieldDto[];
}

export interface CreateFormDto {
  name: string;
  description?: string;
  settings?: FormSettings;
  tags?: string[];
  isActive?: boolean;
  isPublished?: boolean;
  steps: FormStepDto[];
}

export interface UpdateFormDto {
  name?: string;
  description?: string;
  settings?: FormSettings;
  tags?: string[];
  isActive?: boolean;
  isPublished?: boolean;
  steps?: FormStepDto[];
}

export interface TemplateInfo {
  id: StepTemplateType;
  name: string;
  description: string;
  defaultConfig: Record<string, any>;
}

export interface SubmissionMetadata {
  ip?: string;
  userAgent?: string;
  sessionId?: string;
  userId?: string;
  submittedAt?: string;
  clientId?: string;
  source?: string;
  deviceType?: string;
  [key: string]: any;
}

export interface FormSubmission {
  id: string;
  formId?: string;
  data: any[];
  metadata?: SubmissionMetadata;
  status: SubmissionStatus;
  submittedAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface FormSubmissionDto {
  data: any[];
  metadata?: SubmissionMetadata;
}

export interface FormSubmissionResponseDto {
  id: string;
  formId: string;
  status: SubmissionStatus;
  message?: string;
}

export interface FormStats {
  total: number;
  submitted: number;
  completed: number;
  failed: number;
  calendarAssignments: number;
}

// Form service implementation
const FormsService = {
  // Template endpoints
  async getTemplates(): Promise<TemplateInfo[]> {
    try {
      const response = await apiClient.get<TemplateInfo[]>("/templates");
      return response.data;
    } catch (error: any) {
      throw formatApiError(error);
    }
  },

  // Organization form management
  async create(organizationId: string, formData: CreateFormDto): Promise<Form> {
    try {
      const response = await apiClient.post<Form>(
        `/organizations/${organizationId}/forms`,
        formData,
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

  async getById(organizationId: string, formId: string): Promise<Form> {
    try {
      const response = await apiClient.get<Form>(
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
    formData: UpdateFormDto,
  ): Promise<Form> {
    try {
      const response = await apiClient.put<Form>(
        `/organizations/${organizationId}/forms/${formId}`,
        formData,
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

  async publish(organizationId: string, formId: string): Promise<Form> {
    try {
      const response = await apiClient.patch<Form>(
        `/organizations/${organizationId}/forms/${formId}/publish`,
      );
      return response.data;
    } catch (error: any) {
      throw formatApiError(error);
    }
  },

  async unpublish(organizationId: string, formId: string): Promise<Form> {
    try {
      const response = await apiClient.patch<Form>(
        `/organizations/${organizationId}/forms/${formId}/unpublish`,
      );
      return response.data;
    } catch (error: any) {
      throw formatApiError(error);
    }
  },

  // Form submissions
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

  async getSubmissionStats(
    organizationId: string,
    formId: string,
  ): Promise<FormStats> {
    try {
      const response = await apiClient.get<FormStats>(
        `/organizations/${organizationId}/forms/${formId}/stats`,
      );
      return response.data;
    } catch (error: any) {
      throw formatApiError(error);
    }
  },

  // Utility functions for form building
  createEmptyForm(name: string): CreateFormDto {
    return {
      name,
      description: "",
      steps: [],
      isActive: true,
      isPublished: false,
    };
  },

  createEmptyStep(title: string): FormStepDto {
    return {
      title,
      description: "",
      fields: [],
    };
  },

  createTemplateStep(
    title: string,
    template: StepTemplateType,
    config?: Record<string, any>,
  ): FormStepDto {
    return {
      title,
      template,
      config: config || {},
    };
  },

  createEmptyField(name: string, label: string, type: FieldType): FormFieldDto {
    return {
      name,
      label,
      type,
      required: false,
    };
  },

  // Field type utilities
  getFieldTypeLabel(type: FieldType): string {
    const labels: Record<FieldType, string> = {
      [FieldType.TEXT]: "Text Input",
      [FieldType.EMAIL]: "Email",
      [FieldType.TEXTAREA]: "Text Area",
      [FieldType.NUMBER]: "Number",
      [FieldType.PASSWORD]: "Password",
      [FieldType.DATE]: "Date",
      [FieldType.TIME]: "Time",
      [FieldType.DATETIME]: "Date & Time",
      [FieldType.SELECT]: "Dropdown",
      [FieldType.RADIO]: "Radio Buttons",
      [FieldType.CHECKBOX]: "Checkbox",
      [FieldType.SWITCH]: "Switch",
    };
    return labels[type] || type;
  },

  getTemplateLabel(template: StepTemplateType): string {
    const labels: Record<StepTemplateType, string> = {
      [StepTemplateType.DATE_TIME_SELECT]: "Date & Time Selection",
      [StepTemplateType.CONTACT_INFO]: "Contact Information",
    };
    return labels[template] || template;
  },

  // Convert Form entity to UpdateFormDto (removes database fields)
  formToDto(form: Form): UpdateFormDto {
    return {
      name: form.name,
      description: form.description,
      settings: form.settings,
      tags: form.tags,
      isActive: form.isActive,
      isPublished: form.isPublished,
      steps: form.steps.map(stepToDto),
    };
  },

  // Form validation (basic client-side checks)
  validateForm(form: CreateFormDto | UpdateFormDto): {
    isValid: boolean;
    errors: string[];
  } {
    const errors: string[] = [];

    if ("name" in form && !form.name?.trim()) {
      errors.push("Form name is required");
    }

    if ("steps" in form && (!form.steps || form.steps.length === 0)) {
      errors.push("At least one step is required");
    }

    if ("steps" in form && form.steps) {
      form.steps.forEach((step, stepIndex) => {
        if (!step.title?.trim()) {
          errors.push(`Step ${stepIndex + 1}: Title is required`);
        }

        if (step.fields) {
          step.fields.forEach((field, fieldIndex) => {
            if (!field.name?.trim()) {
              errors.push(
                `Step ${stepIndex + 1}, Field ${fieldIndex + 1}: Name is required`,
              );
            }

            if (!field.label?.trim()) {
              errors.push(
                `Step ${stepIndex + 1}, Field ${fieldIndex + 1}: Label is required`,
              );
            }

            if (
              (field.type === FieldType.SELECT ||
                field.type === FieldType.RADIO) &&
              (!field.options || field.options.length === 0)
            ) {
              errors.push(
                `Step ${stepIndex + 1}, Field ${fieldIndex + 1}: Options are required for ${field.type} fields`,
              );
            }
          });
        }
      });
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  },
};

// Helper function to convert FormStep to FormStepDto
function stepToDto(step: FormStep): FormStepDto {
  const dto: FormStepDto = {
    title: step.title,
    description: step.description,
  };

  if (step.template) {
    dto.template = step.template;
    dto.config = step.config;
  } else {
    dto.fields = step.fields.map(fieldToDto);
  }

  return dto;
}

// Helper function to convert FormField to FormFieldDto
function fieldToDto(field: FormField): FormFieldDto {
  return {
    name: field.name,
    label: field.label,
    type: field.type,
    required: field.required,
    options: field.options,
    defaultValue: field.defaultValue,
  };
}

function formatApiError(error: any): Error {
  if (error?.response?.data?.message) {
    if (Array.isArray(error.response.data.message)) {
      return new Error(error.response.data.message.join(", "));
    }
    return new Error(error.response.data.message);
  }

  if (error?.response?.data?.error) {
    return new Error(error.response.data.error);
  }

  return new Error(error?.message || "An unexpected error occurred");
}

export default FormsService;
