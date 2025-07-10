import { applyDecorators, SetMetadata } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { AuthType } from '../enums/auth-type.enum';

export const AUTH_KEY_TYPE = 'authType';

export const Auth = (...authTypes: AuthType[]) => {
  return applyDecorators(
    SetMetadata(AUTH_KEY_TYPE, authTypes),
    ...(authTypes.includes(AuthType.Bearer) ? [ApiBearerAuth('token')] : []),
  );
};
