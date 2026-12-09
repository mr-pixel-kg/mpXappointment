import { createParamDecorator, ExecutionContext } from '@nestjs/common';

import { Form } from '../../modules/forms/entities/form.entity';
import { FormMember } from '../../modules/forms/entities/form-member.entity';
import { FormRole } from '../enums/form-role.enum';

export interface ActiveFormData {
  form: Form;
  formMember: FormMember | null;
  accessRole: FormRole | null;
}

interface FormRequest {
  form?: Form;
  formMember?: FormMember | null;
  formAccessRole?: FormRole;
}

type ActiveFormField = 'form' | 'formMember' | 'accessRole';

export const ActiveForm = createParamDecorator(
  (
    field: ActiveFormField | undefined,
    ctx: ExecutionContext,
  ): Form | FormMember | FormRole | null | ActiveFormData | undefined => {
    const request = ctx.switchToHttp().getRequest<FormRequest>();

    if (field === 'form') {
      return request.form;
    }

    if (field === 'formMember') {
      return request.formMember ?? null;
    }

    if (field === 'accessRole') {
      return request.formAccessRole ?? null;
    }

    return {
      form: request.form!,
      formMember: request.formMember ?? null,
      accessRole: request.formAccessRole ?? null,
    };
  },
);
