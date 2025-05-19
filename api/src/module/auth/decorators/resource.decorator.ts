import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { ApiParam } from '@nestjs/swagger';
import { AuthenticatedRequest } from '../types/auth.types';

const resourceToParamNameMap = {
  organization: 'orgId',
  calendar: 'calendarId',
  timeSegment: 'timeSegmentId',
} as const;

type ResourceName = keyof typeof resourceToParamNameMap;

export function Resource(resourceName: ResourceName): ParameterDecorator {
  const paramName = resourceToParamNameMap[resourceName];
  if (!paramName) {
    throw new Error(
      `Resource decorator: no route param mapping found for resource "${resourceName}"`,
    );
  }

  const paramDecorator = createParamDecorator(
    (_data: unknown, ctx: ExecutionContext) => {
      const request = ctx.switchToHttp().getRequest<AuthenticatedRequest>();
      return request.resources ? request.resources[resourceName] : undefined;
    },
  )();

  return function (
    target: object,
    propertyKey: string | symbol,
    parameterIndex: number,
  ) {
    ApiParam({
      name: paramName,
      description: `ID of the ${resourceName}`,
      required: true,
      type: String,
    })(
      target,
      propertyKey,
      Object.getOwnPropertyDescriptor(
        target,
        propertyKey,
      ) as PropertyDescriptor,
    );

    return paramDecorator(target, propertyKey, parameterIndex);
  };
}
