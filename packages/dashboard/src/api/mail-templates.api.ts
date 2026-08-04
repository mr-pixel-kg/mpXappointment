import { apiClient } from './index';
import type {
  MailTemplateResponse,
  MailTemplateType,
  PreviewResult,
  PreviewTemplatePayload,
  UpsertMailTemplatePayload,
  ValidateTemplatePayload,
  ValidationResult,
  VariablesResult,
} from '@/types/mail-template.types';

export const mailTemplatesApi = {
  findOne: async (
    organizationId: string,
    formId: string,
    templateType: MailTemplateType,
    language: string,
  ): Promise<MailTemplateResponse> => {
    const { data } = await apiClient.get<MailTemplateResponse>(
      `/organizations/${organizationId}/forms/${formId}/mail-templates/${templateType}/${language}`,
    );
    return data;
  },

  upsert: async (
    organizationId: string,
    formId: string,
    templateType: MailTemplateType,
    language: string,
    payload: UpsertMailTemplatePayload,
  ): Promise<MailTemplateResponse> => {
    const { data } = await apiClient.put<MailTemplateResponse>(
      `/organizations/${organizationId}/forms/${formId}/mail-templates/${templateType}/${language}`,
      payload,
    );
    return data;
  },

  delete: async (
    organizationId: string,
    formId: string,
    templateType: MailTemplateType,
    language: string,
  ): Promise<void> => {
    await apiClient.delete(
      `/organizations/${organizationId}/forms/${formId}/mail-templates/${templateType}/${language}`,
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
