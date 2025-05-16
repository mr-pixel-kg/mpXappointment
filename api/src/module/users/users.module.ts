import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from '@/module/users/entities/user.entity';
import { UsersService } from './users.service';
import { UsersController } from './users.controller';
import { MembersModule } from '@/module/members/members.module';

@Module({
  imports: [TypeOrmModule.forFeature([User]), MembersModule],
  providers: [UsersService],
  exports: [UsersService],
  controllers: [UsersController],
})
export class UsersModule {}
