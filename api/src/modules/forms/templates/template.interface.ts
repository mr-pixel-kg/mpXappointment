import { FormFieldDto } from '../dto/form-field.dto';
import { StepTemplateType } from '../enums/step-template-type.enum';

export interface StepTemplate {
  id: StepTemplateType;
  name: string;
  description: string;
  defaultConfig: Record<string, any>;
  generateFields: (config: any) => FormFieldDto[];
}

export interface TemplateInfo {
  id: StepTemplateType;
  name: string;
  description: string;
  defaultConfig: Record<string, any>;
}
