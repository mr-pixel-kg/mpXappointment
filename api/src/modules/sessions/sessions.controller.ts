import {
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Pagination } from 'nestjs-typeorm-paginate';

import { ActiveUser } from '../auth/decorators/active-user.decorator';
import type { ActiveUserData } from '../auth/interfaces/active-user.interface';
import { SessionQueryDto } from './dto/session-query.dto';
import { SessionResponseDto } from './dto/session-response.dto';
import { Session } from './entities/session.entity';
import { SessionsService } from './sessions.service';

@ApiTags('Sessions')
@ApiBearerAuth()
@Controller('sessions')
export class SessionsController {
  constructor(private readonly sessionsService: SessionsService) {}

  @Get()
  @ApiOperation({ summary: 'List Sessions' })
  @ApiResponse({
    status: 200,
    description: 'Returns paginated active sessions',
    type: SessionResponseDto,
  })
  async getSessions(
    @ActiveUser() activeUser: ActiveUserData,
    @Query() query: SessionQueryDto,
  ): Promise<Pagination<Session>> {
    return await this.sessionsService.findUserSessionsPaginated(activeUser.userId, query);
  }

  @Delete('others')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Revoke All Other Sessions' })
  @ApiResponse({ status: 204, description: 'All other sessions revoked successfully' })
  async revokeOtherSessions(@ActiveUser() activeUser: ActiveUserData): Promise<void> {
    await this.sessionsService.invalidateAllExcept(activeUser.userId, activeUser.sessionId);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Revoke Session' })
  @ApiResponse({ status: 204, description: 'Session revoked successfully' })
  @ApiResponse({ status: 404, description: 'Session not found' })
  @ApiResponse({ status: 403, description: 'Not authorized to revoke this session' })
  async revokeSession(
    @ActiveUser() activeUser: ActiveUserData,
    @Param('id', ParseUUIDPipe) sessionId: string,
  ): Promise<void> {
    await this.sessionsService.revokeSessionForUser(activeUser.userId, sessionId);
  }
}
