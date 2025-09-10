import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { OrganizationsService } from '@/modules/organizations/organizations.service';

@Injectable()
export class OrganizationGuard implements CanActivate {
  constructor(private readonly organizationsService: OrganizationsService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const organizationId =
      request.params.organizationId || request.params.organizationId;

    if (!organizationId) {
      return true;
    }

    const organization =
      await this.organizationsService.findById(organizationId);
    if (!organization) {
      throw new ForbiddenException();
    }

    request.organization = organization;
    return true;
  }
}
