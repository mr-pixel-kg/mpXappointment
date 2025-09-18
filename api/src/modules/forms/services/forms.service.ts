import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, QueryRunner } from 'typeorm';
import { Form } from '../entities/form.entity';
import { FormStep } from '../entities/form-step.entity';
import { FormField } from '../entities/form-field.entity';
import { CreateFormDto } from '../dto/create-form.dto';
import { UpdateFormDto } from '../dto/update-form.dto';
import { FormStepDto } from '../dto/form-step.dto';
import { FormFieldDto } from '../dto/form-field.dto';

@Injectable()
export class FormsService {
  constructor(
    @InjectRepository(Form)
    private readonly formRepository: Repository<Form>,
    @InjectRepository(FormStep)
    private readonly stepRepository: Repository<FormStep>,
    @InjectRepository(FormField)
    private readonly fieldRepository: Repository<FormField>,
  ) {}

  async create(
    organizationId: string,
    createFormDto: CreateFormDto,
  ): Promise<Form> {
    const queryRunner =
      this.formRepository.manager.connection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const { steps: _steps, ...formData } = createFormDto;
      const form = this.formRepository.create({
        ...formData,
        organizationId,
      });

      const savedForm = await queryRunner.manager.save(form);

      await this.createStepsAndFields(
        queryRunner,
        savedForm.id,
        createFormDto.steps,
      );

      await queryRunner.commitTransaction();

      return this.findById(savedForm.id);
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  async findById(id: string): Promise<Form> {
    const form = await this.formRepository.findOne({
      where: { id },
      relations: ['organization', 'steps', 'steps.fields'],
      order: {
        steps: {
          stepOrder: 'ASC',
          fields: {
            fieldOrder: 'ASC',
          },
        },
      },
    });

    if (!form) {
      throw new NotFoundException(`Form with ID '${id}' not found`);
    }

    return form;
  }

  async findByOrganization(organizationId: string): Promise<Form[]> {
    return this.formRepository.find({
      where: { organizationId },
      relations: ['steps', 'steps.fields'],
      order: {
        createdAt: 'DESC',
        steps: {
          stepOrder: 'ASC',
          fields: {
            fieldOrder: 'ASC',
          },
        },
      },
    });
  }

  async update(id: string, updateFormDto: UpdateFormDto): Promise<Form> {
    const _form = await this.findById(id);

    const queryRunner =
      this.formRepository.manager.connection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      await queryRunner.manager.update(Form, id, {
        name: updateFormDto.name,
        description: updateFormDto.description,
        settings: updateFormDto.settings,
        tags: updateFormDto.tags,
        isActive: updateFormDto.isActive,
        isPublished: updateFormDto.isPublished,
      });

      if (updateFormDto.steps) {
        await queryRunner.manager.delete(FormStep, { formId: id });

        await this.createStepsAndFields(queryRunner, id, updateFormDto.steps);
      }

      await queryRunner.commitTransaction();

      return this.findById(id);
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  async delete(id: string): Promise<void> {
    const form = await this.findById(id);
    await this.formRepository.remove(form);
  }

  async publishForm(id: string): Promise<Form> {
    const form = await this.findById(id);

    if (!form.steps || form.steps.length === 0) {
      throw new BadRequestException('Cannot publish form without steps');
    }

    form.isPublished = true;
    await this.formRepository.save(form);

    return form;
  }

  async unpublishForm(id: string): Promise<Form> {
    const form = await this.findById(id);
    form.isPublished = false;
    await this.formRepository.save(form);

    return form;
  }

  private async createStepsAndFields(
    queryRunner: QueryRunner,
    formId: string,
    stepDtos: FormStepDto[],
  ): Promise<void> {
    for (let stepIndex = 0; stepIndex < stepDtos.length; stepIndex++) {
      const stepDto = stepDtos[stepIndex];


      if (stepDto.template && stepDto.fields && stepDto.fields.length > 0) {
        throw new BadRequestException(
          `Step ${stepIndex + 1} cannot have both template and custom fields`,
        );
      }

      const stepData = {
        formId,
        stepOrder: stepIndex, 
        title: stepDto.title,
        description: stepDto.description,
        template: stepDto.template,
        config: stepDto.config,
      };

      const insertResult = await queryRunner.manager
        .createQueryBuilder()
        .insert()
        .into(FormStep)
        .values(stepData)
        .returning('*')
        .execute();

      const savedStep = insertResult.raw[0];

      if (stepDto.fields && stepDto.fields.length > 0) {
        await this.createFields(queryRunner, savedStep.id, stepDto.fields);
      }
    }
  }

  private async createFields(
    queryRunner: QueryRunner,
    stepId: string,
    fieldDtos: FormFieldDto[],
  ): Promise<void> {
    for (let fieldIndex = 0; fieldIndex < fieldDtos.length; fieldIndex++) {
      const fieldDto = fieldDtos[fieldIndex];

      if (!fieldDto.name || fieldDto.name.trim() === '') {
        throw new BadRequestException(
          `Field ${fieldIndex + 1} must have a name`,
        );
      }

      if (!fieldDto.label || fieldDto.label.trim() === '') {
        throw new BadRequestException(
          `Field ${fieldIndex + 1} must have a label`,
        );
      }

      const fieldData = {
        stepId,
        fieldOrder: fieldIndex, 
        name: fieldDto.name.trim(),
        label: fieldDto.label.trim(),
        type: fieldDto.type,
        required: fieldDto.required || false,
        options: fieldDto.options,
        defaultValue: fieldDto.defaultValue,
      };

      await queryRunner.manager
        .createQueryBuilder()
        .insert()
        .into(FormField)
        .values(fieldData)
        .execute();
    }
  }
}
