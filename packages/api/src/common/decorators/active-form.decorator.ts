import { createParamDecorator, ExecutionContext } from '@nestjs/common';

import { Form } from '../../modules/forms/entities/form.entity';
import { FormMember } from '../../modules/forms/entities/form-member.entity';

export interface ActiveFormData {
  form: Form;
  formMember: FormMember | null;
}

interface FormRequest {
  form?: Form;
  formMember?: FormMember | null;
}

type ActiveFormField = 'form' | 'formMember';

export const ActiveForm = createParamDecorator(
  (
    field: ActiveFormField | undefined,
    ctx: ExecutionContext,
  ): Form | FormMember | null | ActiveFormData | undefined => {
    const request = ctx.switchToHttp().getRequest<FormRequest>();

    if (field === 'form') {
      return request.form;
    }

    if (field === 'formMember') {
      return request.formMember ?? null;
    }

    return {
      form: request.form!,
      formMember: request.formMember ?? null,
    };
  },
);
