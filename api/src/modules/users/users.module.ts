import { Module } from '@nestjs/common';
import { UsersService } from './users.service';
import { UsersController } from './users.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from './entities/user.entity';
import { UserProfilePicture } from '@/modules/users/entities/user-pfp.entity';

@Module({
  imports: [TypeOrmModule.forFeature([User, UserProfilePicture])],
  controllers: [UsersController],
  providers: [UsersService],
  exports: [UsersService],
})
export class UsersModule {}
