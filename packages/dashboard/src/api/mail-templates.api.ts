import { apiClient } from './index';
import { SHARED_LANGUAGE_SEGMENT } from '@/types/mail-template.types';
import type {
  MailTemplateLanguage,
  MailTemplateResponse,
  MailTemplateType,
  PreviewResult,
  PreviewTemplatePayload,
  UpsertMailTemplatePayload,
  ValidateTemplatePayload,
  ValidationResult,
  VariablesResult,
} from '@/types/mail-template.types';

function languageSegment(language: MailTemplateLanguage | null): string {
  return language ?? SHARED_LANGUAGE_SEGMENT;
}

export const mailTemplatesApi = {
  findAll: async (organizationId: string, formId: string): Promise<MailTemplateResponse[]> => {
    const { data } = await apiClient.get<MailTemplateResponse[]>(
      `/organizations/${organizationId}/forms/${formId}/mail-templates`,
    );
    return data;
  },

  findOne: async (
    organizationId: string,
    formId: string,
    templateType: MailTemplateType,
    language: MailTemplateLanguage | null,
  ): Promise<MailTemplateResponse> => {
    const { data } = await apiClient.get<MailTemplateResponse>(
      `/organizations/${organizationId}/forms/${formId}/mail-templates/${templateType}/${languageSegment(language)}`,
    );
    return data;
  },

  upsert: async (
    organizationId: string,
    formId: string,
    templateType: MailTemplateType,
    language: MailTemplateLanguage | null,
    payload: UpsertMailTemplatePayload,
  ): Promise<MailTemplateResponse> => {
    const { data } = await apiClient.put<MailTemplateResponse>(
      `/organizations/${organizationId}/forms/${formId}/mail-templates/${templateType}/${languageSegment(language)}`,
      payload,
    );
    return data;
  },

  delete: async (
    organizationId: string,
    formId: string,
    templateType: MailTemplateType,
    language: MailTemplateLanguage | null,
  ): Promise<void> => {
    await apiClient.delete(
      `/organizations/${organizationId}/forms/${formId}/mail-templates/${templateType}/${languageSegment(language)}`,
    );
  },

  unlink: async (
    organizationId: string,
    formId: string,
    templateType: MailTemplateType,
    language: MailTemplateLanguage,
  ): Promise<MailTemplateResponse> => {
    const { data } = await apiClient.post<MailTemplateResponse>(
      `/organizations/${organizationId}/forms/${formId}/mail-templates/${templateType}/${language}/unlink`,
    );
    return data;
  },

  relink: async (
    organizationId: string,
    formId: string,
    templateType: MailTemplateType,
    language: MailTemplateLanguage,
  ): Promise<void> => {
    await apiClient.post(
      `/organizations/${organizationId}/forms/${formId}/mail-templates/${templateType}/${language}/relink`,
    );
  },

  validate: async (
    organizationId: string,
    formId: string,
    payload: ValidateTemplatePayload,
  ): Promise<ValidationResult> => {
    const { data } = await apiClient.post<ValidationResult>(
      `/organizations/${organizationId}/forms/${formId}/mail-templates/validate`,
      payload,
    );
    return data;
  },

  preview: async (
    organizationId: string,
    formId: string,
    payload: PreviewTemplatePayload,
  ): Promise<PreviewResult> => {
    const { data } = await apiClient.post<PreviewResult>(
      `/organizations/${organizationId}/forms/${formId}/mail-templates/preview`,
      payload,
    );
    return data;
  },

  getVariables: async (
    organizationId: string,
    templateType: MailTemplateType,
  ): Promise<VariablesResult> => {
    const { data } = await apiClient.get<VariablesResult>(
      `/organizations/${organizationId}/mail-templates/variables/${templateType}`,
    );
    return data;
  },
};
