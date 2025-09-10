import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Form } from '../entities/form.entity';
import { FormDefinitionDto } from '../dto/form-definition.dto';
import { FieldDto } from '../dto/field.dto';
import { FormTemplateDefinition, getTemplateMap } from '../templates';

@Injectable()
export class FormsService {
  private readonly templates: Map<string, FormTemplateDefinition>;

  constructor(
    @InjectRepository(Form)
    private readonly formRepository: Repository<Form>,
  ) {
    this.templates = getTemplateMap();
  }

  async create(
    organizationId: string,
    formDefinition: FormDefinitionDto,
  ): Promise<Form> {
    const existingForm = await this.formRepository.findOne({
      where: { formId: formDefinition.formId },
    });

    if (existingForm) {
      throw new ConflictException(
        `Form with ID '${formDefinition.formId}' already exists`,
      );
    }

    const form = this.formRepository.create({
      formId: formDefinition.formId,
      title: formDefinition.title,
      description: formDefinition.description,
      definition: formDefinition,
      organizationId,
    });

    return await this.formRepository.save(form);
  }

  async findById(id: string): Promise<Form> {
    const form = await this.formRepository.findOne({
      where: { id },
      relations: {
        organization: {
          profilePicture: {
            organization: true,
          },
        },
      },
    });

    if (!form) {
      throw new NotFoundException(`Form with ID '${id}' not found`);
    }

    return form;
  }

  async findByFormId(formId: string): Promise<Form> {
    const form = await this.formRepository.findOne({
      where: { formId, isActive: true },
      relations: {
        organization: {
          profilePicture: {
            organization: true,
          },
        },
      },
    });

    if (!form) {
      throw new NotFoundException(`Form with ID '${formId}' not found`);
    }

    return form;
  }

  async findByOrganization(organizationId: string): Promise<Form[]> {
    return await this.formRepository.find({
      where: { organizationId },
      relations: {
        organization: {
          profilePicture: {
            organization: true,
          },
        },
      },
      order: { updatedAt: 'DESC' },
    });
  }

  async update(id: string, formDefinition: FormDefinitionDto): Promise<Form> {
    const form = await this.findById(id);
    form.title = formDefinition.title;
    form.description = formDefinition.description;
    form.definition = formDefinition;
    return await this.formRepository.save(form);
  }

  async deactivate(id: string): Promise<Form> {
    const form = await this.findById(id);
    form.isActive = false;
    return await this.formRepository.save(form);
  }

  async activate(id: string): Promise<Form> {
    const form = await this.findById(id);
    form.isActive = true;
    return await this.formRepository.save(form);
  }

  async delete(id: string): Promise<void> {
    const result = await this.formRepository.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException(`Form with ID '${id}' not found`);
    }
  }

  async duplicate(
    id: string,
    newFormId: string,
    newTitle?: string,
  ): Promise<Form> {
    const sourceForm = await this.findById(id);

    const existingForm = await this.formRepository.findOne({
      where: { formId: newFormId },
    });

    if (existingForm) {
      throw new ConflictException(`Form with ID '${newFormId}' already exists`);
    }

    const duplicatedForm = this.formRepository.create({
      formId: newFormId,
      title: newTitle || `${sourceForm.title} (Copy)`,
      description: sourceForm.description,
      definition: { ...sourceForm.definition },
      organizationId: sourceForm.organizationId,
      isActive: true,
    });

    return await this.formRepository.save(duplicatedForm);
  }

  getTemplate(templateName: string): FormTemplateDefinition {
    const template = this.templates.get(templateName);
    if (!template) {
      throw new BadRequestException(
        `Template '${templateName}' is not supported. Available templates: ${Array.from(this.templates.keys()).join(', ')}`,
      );
    }
    return template;
  }

  getAllTemplates(): FormTemplateDefinition[] {
    return Array.from(this.templates.values());
  }

  generateTemplateFields(
    templateName: string,
    config?: Record<string, any>,
  ): FieldDto[] {
    const template = this.getTemplate(templateName);
    this.validateTemplateConfig(templateName, config || {});
    return template.generateFields(config);
  }

  isValidTemplate(templateName: string): boolean {
    return this.templates.has(templateName);
  }

  getAvailableTemplateNames(): string[] {
    return Array.from(this.templates.keys());
  }

  private validateTemplateConfig(
    templateName: string,
    config: Record<string, any>,
  ): void {
    switch (templateName) {
      case 'DateTimePicker':
        this.validateDateTimePickerConfig(config);
        break;
      case 'DurationSelector':
        this.validateDurationSelectorConfig(config);
        break;
      case 'LocationSelector':
        this.validateLocationSelectorConfig(config);
        break;
    }
  }

  private validateDateTimePickerConfig(config: Record<string, any>): void {
    if (config.minDate && config.maxDate) {
      const minDate = new Date(config.minDate);
      const maxDate = new Date(config.maxDate);
      if (minDate >= maxDate) {
        throw new BadRequestException('minDate must be before maxDate');
      }
    }
    if (config.timeIntervalMinutes && config.timeIntervalMinutes <= 0) {
      throw new BadRequestException(
        'timeIntervalMinutes must be greater than 0',
      );
    }
  }

  private validateDurationSelectorConfig(config: Record<string, any>): void {
    if (config.durations && !Array.isArray(config.durations)) {
      throw new BadRequestException('durations must be an array of numbers');
    }
    if (
      config.durations &&
      config.durations.some((d: any) => typeof d !== 'number' || d <= 0)
    ) {
      throw new BadRequestException('all durations must be positive numbers');
    }
  }

  private validateLocationSelectorConfig(config: Record<string, any>): void {
    if (!config.allowVirtual && !config.allowInPerson) {
      throw new BadRequestException(
        'at least one location type must be allowed',
      );
    }
    if (config.locations && !Array.isArray(config.locations)) {
      throw new BadRequestException('locations must be an array');
    }
  }
}
