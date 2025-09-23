import { StepTemplate, TemplateInfo } from './template.interface';

export { TemplateInfo };
import { StepTemplateType } from '../enums/step-template-type.enum';
import { dateTimeSelectTemplate } from './templates/date-time-select.template';
import { contactInfoTemplate } from './templates/contact-info.template';

export const TEMPLATE_REGISTRY: Record<StepTemplateType, StepTemplate> = {
  [StepTemplateType.DATE_TIME_SELECT]: dateTimeSelectTemplate,
  [StepTemplateType.CONTACT_INFO]: contactInfoTemplate,
};

export function getTemplate(
  templateType: StepTemplateType,
): StepTemplate | null {
  return TEMPLATE_REGISTRY[templateType] || null;
}

export function getAllTemplates(): TemplateInfo[] {
  return Object.values(TEMPLATE_REGISTRY).map((template) => ({
    id: template.id,
    name: template.name,
    description: template.description,
    defaultConfig: template.defaultConfig,
  }));
}

export function getTemplateInfo(
  templateType: StepTemplateType,
): TemplateInfo | null {
  const template = TEMPLATE_REGISTRY[templateType];
  if (!template) return null;

  return {
    id: template.id,
    name: template.name,
    description: template.description,
    defaultConfig: template.defaultConfig,
  };
}
