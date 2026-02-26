import { forwardRef, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { AuditModule } from '../audit/audit.module';
import { UsersModule } from '../users/users.module';
import { TwoFactorBackupCode } from './entities/two-factor-backup-code.entity';
import { TwoFactorChallenge } from './entities/two-factor-challenge.entity';
import { TwoFactorConfig } from './entities/two-factor-config.entity';
import { TwoFactorController } from './two-factor.controller';
import { TwoFactorService } from './two-factor.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([TwoFactorConfig, TwoFactorBackupCode, TwoFactorChallenge]),
    AuditModule,
    forwardRef(() => UsersModule),
  ],
  controllers: [TwoFactorController],
  providers: [TwoFactorService],
  exports: [TwoFactorService],
})
export class TwoFactorModule {}
