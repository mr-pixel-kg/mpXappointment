import { Injectable } from '@nestjs/common';
import { PinoLogger, InjectPinoLogger } from 'nestjs-pino';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '@/modules/users/entities/user.entity';
import { UserRole } from '@/modules/users/enums/user-role.enum';
import * as bcrypt from 'bcrypt';

@Injectable()
export class UserSeedService {
  constructor(
    @InjectPinoLogger(UserSeedService.name)
    private readonly logger: PinoLogger,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  async run(): Promise<void> {
    const users: Partial<User>[] = [];
    const password = await bcrypt.hash('Password123!', 10);

    const fixedUsers = [
      {
        firstName: 'Alice',
        lastName: 'Johnson',
        email: 'alice.johnson@example.com',
        role: UserRole.USER,
      },
      {
        firstName: 'Bob',
        lastName: 'Smith',
        email: 'bob.smith@example.com',
        role: UserRole.USER,
      },
      {
        firstName: 'Charlie',
        lastName: 'Davis',
        email: 'charlie.davis@example.com',
        role: UserRole.USER,
      },
      {
        firstName: 'Diana',
        lastName: 'Miller',
        email: 'diana.miller@example.com',
        role: UserRole.USER,
      },
      {
        firstName: 'Admin',
        lastName: 'User',
        email: 'admin@example.com',
        role: UserRole.ADMIN,
      },
    ];

    for (const userData of fixedUsers) {
      const exists = await this.userRepository.findOne({
        where: { email: userData.email },
      });
      if (!exists) {
        users.push({
          ...userData,
          password,
          emailVerified: true,
        });
      }
    }

    if (users.length > 0) {
      await this.userRepository.save(users);
      this.logger.info(`Created ${users.length} users`);
    } else {
      this.logger.info('All users already exist');
    }
  }
}
