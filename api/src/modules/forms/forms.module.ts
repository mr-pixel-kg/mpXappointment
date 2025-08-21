import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Form } from './entities/form.entity';
import { FormSubmission } from './entities/form-submission.entity';
import { FormsController } from './controllers/forms.controller';
import { FormsService } from './services/forms.service';
import { FormValidationService } from './services/form-validation.service';
import { FormSubmissionService } from './services/form-submission.service';

@Module({
  imports: [TypeOrmModule.forFeature([Form, FormSubmission])],
  controllers: [FormsController],
  providers: [FormsService, FormValidationService, FormSubmissionService],
  exports: [FormsService, FormValidationService, FormSubmissionService],
})
export class FormsModule {}
