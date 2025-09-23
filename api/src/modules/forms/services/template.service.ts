import { Injectable, BadRequestException } from '@nestjs/common';
import { FormStepDto } from '../dto/form-step.dto';
import {
  getTemplate,
  getAllTemplates,
  TemplateInfo,
} from '../templates/template.registry';

@Injectable()
export class TemplateService {
  getAvailableTemplates(): TemplateInfo[] {
    return getAllTemplates();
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
}
