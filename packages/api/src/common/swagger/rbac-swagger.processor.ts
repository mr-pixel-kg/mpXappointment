import type { Type } from '@nestjs/common';
import { DiscoveryService, Reflector } from '@nestjs/core';
import type { OpenAPIObject } from '@nestjs/swagger';
import type { OperationObject } from '@nestjs/swagger/dist/interfaces/open-api-spec.interface';

import { PERMISSIONS_KEY } from '../../modules/rbac/decorators/require-permissions.decorator';
import { RbacService } from '../../modules/rbac/rbac.service';
import type { Permission } from '../../modules/rbac/rbac.types';

export interface RbacSwaggerOptions {
  includeInDescription?: boolean;
}

interface ControllerMethodInfo {
  controllerName: string;
  methodName: string;
  permissions: Permission[];
}

export class RbacSwaggerProcessor {
  constructor(
    private readonly discoveryService: DiscoveryService,
    private readonly reflector: Reflector,
    private readonly rbacService: RbacService,
  ) {}

  process(document: OpenAPIObject, options: RbacSwaggerOptions = {}): OpenAPIObject {
    const { includeInDescription = true } = options;

    const controllerPermissions = this.collectPermissionMetadata();

    for (const pathItem of Object.values(document.paths || {})) {
      for (const method of ['get', 'post', 'put', 'patch', 'delete'] as const) {
        const operation = pathItem[method];
        if (!operation) continue;

        const permissions = this.findPermissionsForOperation(operation, controllerPermissions);

        if (permissions && permissions.length > 0) {
          this.enrichOperation(operation, permissions, {
            includeInDescription,
          });
        }
      }
    }

    return document;
  }

  private collectPermissionMetadata(): ControllerMethodInfo[] {
    const result: ControllerMethodInfo[] = [];

    const controllers = this.discoveryService.getControllers();

    for (const wrapper of controllers) {
      const instance = wrapper.instance as object | null;
      const metatype = wrapper.metatype as Type | null;
      if (!instance || !metatype) continue;

      const prototype = Object.getPrototypeOf(instance) as Record<string, unknown>;
      const methodNames = Object.getOwnPropertyNames(prototype).filter(
        (name) => name !== 'constructor',
      );

      for (const methodName of methodNames) {
        const handler = prototype[methodName];
        if (typeof handler !== 'function') continue;

        const permissions = this.reflector.get<Permission[]>(PERMISSIONS_KEY, handler as Type);

        if (permissions && permissions.length > 0) {
          result.push({
            controllerName: metatype.name,
            methodName,
            permissions,
          });
        }
      }
    }

    return result;
  }

  private findPermissionsForOperation(
    operation: OperationObject,
    controllerPermissions: ControllerMethodInfo[],
  ): Permission[] | undefined {
    if (!operation.operationId) return undefined;

    for (const info of controllerPermissions) {
      const expectedOpId = `${info.controllerName}_${info.methodName}`;
      if (operation.operationId === expectedOpId) {
        return info.permissions;
      }
    }

    return undefined;
  }

  private enrichOperation(
    operation: OperationObject,
    permissions: Permission[],
    options: Required<RbacSwaggerOptions>,
  ): void {
    if (options.includeInDescription) {
      const permissionDetails = permissions.map((p) => this.rbacService.getRolePermissionInfo(p));
      const permBlock = this.formatPermissionBlock(permissionDetails);
      operation.description = operation.description
        ? `${operation.description}\n\n${permBlock}`
        : permBlock;
    }
  }

  private formatPermissionBlock(
    details: ReturnType<RbacService['getRolePermissionInfo']>[],
  ): string {
    const lines = ['---', '### Required Permissions', ''];

    for (const detail of details) {
      lines.push(`**Permission:** \`${detail.scope}:${detail.resource}.${detail.action}\``);
      lines.push('');
      lines.push(
        `**Scope:** ${detail.scope === 'global' ? 'Global (Platform-wide)' : 'Organization'}`,
      );
      lines.push('');

      if (detail.roles.length > 0) {
        lines.push('**Allowed Roles:**');
        for (const role of detail.roles) {
          lines.push(`- ${role.label}`);
        }
      } else {
        lines.push('**Allowed Roles:** None (permission not granted to any role)');
      }
      lines.push('');
    }

    return lines.join('\n');
  }
}
