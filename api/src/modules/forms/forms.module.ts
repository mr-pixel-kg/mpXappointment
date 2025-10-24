import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Form } from './entities/form.entity';
import { FormStep } from './entities/form-step.entity';
import { FormField } from './entities/form-field.entity';
import { FormSubmission } from './entities/form-submission.entity';
import { FormsController } from './forms.controller';
import { FormsService } from './services/forms.service';
import { TemplateService } from './services/template.service';
import { FormSubmissionService } from './services/form-submission.service';
import { FormValidationService } from './services/form-validation.service';
import { FormConditionService } from './services/form-condition.service';
import { Calendar } from '@/modules/calendars/entities/calendar.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Form,
      FormStep,
      FormField,
      FormSubmission,
      Calendar,
    ]),
  ],
  controllers: [FormsController],
  providers: [
    FormsService,
    TemplateService,
    FormSubmissionService,
    FormValidationService,
    FormConditionService,
  ],
  exports: [FormsService, FormSubmissionService],
})
export class FormsModule {}
