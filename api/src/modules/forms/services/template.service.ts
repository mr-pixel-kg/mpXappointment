import { Injectable, BadRequestException } from '@nestjs/common';
import { FormStepDto } from '../dto/form-step.dto';
import { StepTemplateType } from '../enums/step-template-type.enum';
import {
  getTemplate,
  getAllTemplates,
  getTemplateInfo,
  TemplateInfo,
} from '../templates/template.registry';

@Injectable()
export class TemplateService {
  getAvailableTemplates(): TemplateInfo[] {
    return getAllTemplates();
  }

  getTemplateInfo(templateType: StepTemplateType): TemplateInfo {
    const templateInfo = getTemplateInfo(templateType);
    if (!templateInfo) {
      throw new BadRequestException(`Template '${templateType}' not found`);
    }
    return templateInfo;
  }

  expandTemplateStep(step: FormStepDto): FormStepDto {
    if (!step.template) {
      return step; 
    }

    const template = getTemplate(step.template);
    if (!template) {
      throw new BadRequestException(`Template '${step.template}' not found`);
    }

    const config = { ...template.defaultConfig, ...step.config };

    const generatedFields = template.generateFields(config);

    return {
      title: step.title || config.title || template.name,
      description: step.description || config.description,
      fields: generatedFields,
      template: undefined,
      config: undefined,
    };
  }

  validateTemplateConfig(templateType: StepTemplateType, config: any): boolean {
    const template = getTemplate(templateType);
    if (!template) {
      throw new BadRequestException(`Template '${templateType}' not found`);
    }

    if (config && typeof config !== 'object') {
      throw new BadRequestException('Template config must be an object');
    }

    switch (templateType) {
      case StepTemplateType.DATE_TIME_SELECT:
        return this.validateDateTimeSelectConfig(config);
      case StepTemplateType.CONTACT_INFO:
        return this.validateContactInfoConfig(config);
      default:
        return true;
    }
  }

  private validateDateTimeSelectConfig(config: any): boolean {
    if (!config) return true;

    if (config.minDate !== undefined && typeof config.minDate !== 'number') {
      throw new BadRequestException('minDate must be a number');
    }

    if (config.maxDate !== undefined && typeof config.maxDate !== 'number') {
      throw new BadRequestException('maxDate must be a number');
    }

    if (config.timeSlots && !Array.isArray(config.timeSlots)) {
      throw new BadRequestException('timeSlots must be an array');
    }

    return true;
  }

  private validateContactInfoConfig(config: any): boolean {
    if (!config) return true;

    if (
      config.includePhone !== undefined &&
      typeof config.includePhone !== 'boolean'
    ) {
      throw new BadRequestException('includePhone must be a boolean');
    }

    if (
      config.includeEmail !== undefined &&
      typeof config.includeEmail !== 'boolean'
    ) {
      throw new BadRequestException('includeEmail must be a boolean');
    }

    if (
      config.includePreferences !== undefined &&
      typeof config.includePreferences !== 'boolean'
    ) {
      throw new BadRequestException('includePreferences must be a boolean');
    }

    if (config.contactMethods && !Array.isArray(config.contactMethods)) {
      throw new BadRequestException('contactMethods must be an array');
    }

    return true;
  }
}
