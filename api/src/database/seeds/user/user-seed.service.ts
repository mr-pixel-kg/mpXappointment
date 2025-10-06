import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '@/modules/users/entities/user.entity';
import { UserRole } from '@/modules/users/enums/user-role.enum';
import * as bcrypt from 'bcrypt';
import { faker } from '@faker-js/faker';

@Injectable()
export class UserSeedService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  async run(): Promise<void> {
    const existingCount = await this.userRepository.count();
    if (existingCount > 0) {
      console.log('Users already exist, skipping...');
      return;
    }

    const users: Partial<User>[] = [];
    const password = await bcrypt.hash('Password123!', 10);

    users.push({
      firstName: 'Admin',
      lastName: 'User',
      email: 'admin@example.com',
      password,
      role: UserRole.ADMIN,
      emailVerified: true,
    });

    users.push({
      firstName: 'Alice',
      lastName: 'Johnson',
      email: 'alice.johnson@example.com',
      password,
      role: UserRole.USER,
      emailVerified: true,
    });

    users.push({
      firstName: 'Bob',
      lastName: 'Smith',
      email: 'bob.smith@example.com',
      password,
      role: UserRole.USER,
      emailVerified: true,
    });

    for (let i = 0; i < 12; i++) {
      const firstName = faker.person.firstName();
      const lastName = faker.person.lastName();
      users.push({
        firstName,
        lastName,
        email: faker.internet.email({ firstName, lastName }).toLowerCase(),
        password,
        role: UserRole.USER,
        emailVerified: true,
      });
    }

    await this.userRepository.save(users);
    console.log(`Created ${users.length} users`);
  }
}
