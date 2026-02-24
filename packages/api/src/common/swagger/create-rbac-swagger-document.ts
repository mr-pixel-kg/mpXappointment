import type { INestApplication } from '@nestjs/common';
import { DiscoveryService, Reflector } from '@nestjs/core';
import type { OpenAPIObject } from '@nestjs/swagger';
import { SwaggerModule } from '@nestjs/swagger';

import { RbacService } from '../../modules/rbac/rbac.service';
import type { RbacSwaggerOptions } from './rbac-swagger.processor';
import { RbacSwaggerProcessor } from './rbac-swagger.processor';

export interface CreateRbacSwaggerDocumentOptions {
  rbacOptions?: RbacSwaggerOptions;
}

export function createRbacSwaggerDocument(
  app: INestApplication,
  config: Parameters<typeof SwaggerModule.createDocument>[1],
  options: CreateRbacSwaggerDocumentOptions = {},
): OpenAPIObject {
  const document = SwaggerModule.createDocument(app, config);

  const discoveryService = app.get(DiscoveryService);
  const reflector = app.get(Reflector);
  const rbacService = app.get(RbacService);

  const processor = new RbacSwaggerProcessor(discoveryService, reflector, rbacService);

  return processor.process(document, options.rbacOptions);
}
