import { Module } from '@nestjs/common';
import { ConfigModule } from './config/config.module';
import { DatabaseModule } from './database/database.module';
import { UserModule } from '@/module/user/user.module';
import { AuthModule } from './module/auth/auth.module';
@Module({
  imports: [ConfigModule, DatabaseModule, UserModule, AuthModule],
})
export class AppModule {}
