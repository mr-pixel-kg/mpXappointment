import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsWhere, ILike, Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { User, Role } from './entity/user.entity';
import { paginate, Paginated, PaginateQuery } from 'nestjs-paginate';

@Injectable()
export class UserService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  async createUser(
    email: string,
    password: string,
    firstName: string,
    lastName: string,
    role: Role = Role.User,
  ): Promise<User> {
    const existingUser = await this.userRepository.findOne({
      where: { email },
    });
    if (existingUser) {
      throw new BadRequestException('Email already in use');
    }

    const user = this.userRepository.create({
      email,
      password,
      firstName,
      lastName,
      role,
    });
    return this.userRepository.save(user);
  }

  async findUserByEmail(email: string): Promise<User | null> {
    const user = await this.userRepository.findOne({ where: { email } });
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return user;
  }

  async findUserById(id: string): Promise<User> {
    const user = await this.userRepository.findOne({ where: { id } });
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return user;
  }

  async findAll(query: PaginateQuery): Promise<Paginated<User>> {
    return paginate<User>(query, this.userRepository, {
      nullSort: 'last',
      defaultSortBy: [['id', 'DESC']],
      sortableColumns: [
        'createdAt',
        'updatedAt',
        'id',
        'firstName',
        'lastName',
        'email',
      ],
      searchableColumns: ['firstName', 'lastName', 'email'],
    });
  }

  async validatePassword(user: User, password: string): Promise<boolean> {
    return bcrypt.compare(password, user.password);
  }

  async updateUser(user: User, updates: Partial<User>): Promise<User> {
    await this.userRepository.update(user.id, updates);
    return this.findUserById(user.id);
  }

  async deleteUser(user: User): Promise<void> {
    const result = await this.userRepository.delete(user.id);
    if (result.affected === 0) {
      throw new NotFoundException('User not found');
    }
  }
}
