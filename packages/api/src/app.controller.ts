import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { Public } from './modules/auth/decorators/public.decorator';

import * as packageJson from '../package.json';

@ApiTags('App')
@Controller()
@Public()
export class AppController {
  @Get()
  @ApiOperation({ summary: 'Version & Status' })
  @ApiResponse({ status: 200, description: 'Returns current version and status' })
  getRoot() {
    return {
      version: packageJson.version,
      status: 'ok',
    };
  }
}
