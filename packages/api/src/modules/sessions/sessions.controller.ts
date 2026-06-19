import {
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Query,
  UnauthorizedException,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { ActiveUser } from '../auth/decorators/active-user.decorator';
import type { ActiveUserData } from '../auth/interfaces/active-user.interface';
import { Role } from '../rbac/enums/role.enum';
import { UsersService } from '../users/users.service';
import { PaginatedSessionResponseDto } from './dto/paginated-session-response.dto';
import { SessionQueryDto } from './dto/session-query.dto';
import { SessionsService } from './sessions.service';

@ApiTags('Sessions')
@ApiBearerAuth('access_token')
@Controller('sessions')
export class SessionsController {
  constructor(
    private readonly sessionsService: SessionsService,
    private readonly usersService: UsersService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'List Sessions' })
  @ApiResponse({
    status: 200,
    description: 'Returns paginated active sessions',
    type: PaginatedSessionResponseDto,
  })
  async getSessions(
    @ActiveUser() activeUser: ActiveUserData,
    @Query() query: SessionQueryDto,
  ): Promise<PaginatedSessionResponseDto> {
    if (!activeUser.sessionId) {
      throw new UnauthorizedException('Session required');
    }
    return await this.sessionsService.findUserSessionsPaginated(
      activeUser.userId,
      activeUser.sessionId,
      query,
    );
  }

  @Delete('others')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Revoke other sessions' })
  @ApiResponse({ status: 204, description: 'All other sessions revoked successfully' })
  async revokeOtherSessions(@ActiveUser() activeUser: ActiveUserData): Promise<void> {
    if (!activeUser.sessionId) {
      throw new UnauthorizedException('Session required');
    }
    await this.sessionsService.invalidateAllExcept(
      activeUser.userId,
      activeUser.sessionId,
      activeUser.userId,
    );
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
    const user = await this.usersService.findById(activeUser.userId);
    const isAdmin = user.role === Role.ADMIN;
    await this.sessionsService.revokeSessionForUser(activeUser.userId, sessionId, isAdmin);
  }
}
