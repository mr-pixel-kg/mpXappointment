import { Controller, Get } from '@nestjs/common';
import { Auth } from '@/modules/auth/decorators/auth.decorator';
import { AuthType } from '@/modules/auth/enums/auth-type.enum';

@Auth(AuthType.None)
@Controller('metrics/health')
export class MetricsController {
  @Get()
  health(): { status: string } {
    return {
      status: 'healthy',
    };
  }

  @Get('test')
  test(): { status: string } {
    throw new Error('test');
  }
}
