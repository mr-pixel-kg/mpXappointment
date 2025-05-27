import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '@/module/users/entities/user.entity';
import { paginate, Paginated, PaginateQuery } from 'nestjs-paginate';
import { Pfp } from '@/module/users/entities/pfp.entity';
import speakeasy from 'speakeasy';
import qrcode from 'qrcode';
@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Pfp)
    private readonly pfpRepository: Repository<Pfp>,
  ) {}

  async findUserByEmail(email: string): Promise<User | null> {
    return await this.userRepository.findOne({
      where: { email },
      select: [
        'id',
        'email',
        'firstName',
        'lastName',
        'role',
        'isTwoFactorEnabled',
        'twoFactorSecret',
      ],
    });
  }

  async findUserById(id: string): Promise<User | null> {
    return await this.userRepository.findOne({
      where: { id },
      select: [
        'id',
        'email',
        'firstName',
        'lastName',
        'role',
        'pfp',
        'isTwoFactorEnabled',
      ],
    });
  }

  async findUserPasswordById(id: string): Promise<User | null> {
    return await this.userRepository.findOne({
      where: { id },
      select: [
        'id',
        'email',
        'password',
        'firstName',
        'lastName',
        'role',
        'twoFactorSecret',
        'isTwoFactorEnabled',
      ],
    });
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

  async updateProfilePicture(
    userId: string,
    buffer: Buffer,
  ): Promise<User | null> {
    const user = await this.userRepository.findOne({
      where: { id: userId },
      relations: ['pfp'],
    });

    if (!user) {
      throw new BadRequestException('User not found');
    }

    if (user.pfp) {
      await this.pfpRepository.remove(user.pfp);
    }

    const newPfp = this.pfpRepository.create({
      data: buffer,
      user: user,
    });

    await this.pfpRepository.save(newPfp);

    return this.findUserById(userId);
  }

  async getPfpById(pfpId: string): Promise<Buffer | null> {
    try {
      const pfp = await this.pfpRepository.findOne({
        where: { id: pfpId },
        select: ['data'],
      });
      return pfp?.data ?? null;
    } catch {
      return null;
    }
  }

  async updateUser(user: User, updates: Partial<User>): Promise<User> {
    if (updates.password) {
      const tempUser = new User();
      updates.password = await tempUser.hashPassword(updates.password);
    }

    await this.userRepository.update(user.id, updates);
    const updatedUser = await this.findUserById(user.id);
    if (!updatedUser) {
      throw new NotFoundException('User not found');
    }
    return updatedUser;
  }

  async deleteUser(user: User): Promise<void> {
    const result = await this.userRepository.delete(user.id);
    if (result.affected === 0) {
      throw new NotFoundException('User not found');
    }
  }

  async generateTwoFactorSecret(user: User) {
    const fetchedUser = await this.userRepository.findOneOrFail({
      where: { id: user.id },
    });
    if (fetchedUser.twoFactorSecret && fetchedUser.isTwoFactorEnabled) {
      throw new ForbiddenException('2FA already enabled.');
    }
    const secret = speakeasy.generateSecret({
      name: `mpXappointment (${user.email})`,
    });

    await this.userRepository.update(user.id, {
      twoFactorSecret: secret.base32,
      isTwoFactorEnabled: false,
    });

    return { secret: secret.base32 };
  }
  async getTwoFactorQRCode(user: User): Promise<Buffer> {
    const fetchedUser = await this.userRepository.findOneOrFail({
      where: { id: user.id },
    });
    let secret = fetchedUser.twoFactorSecret;
    if (fetchedUser.isTwoFactorEnabled) {
      throw new ForbiddenException('2FA secret not found or already enabled.');
    }
    if (!secret) {
      const { secret: generatedSecret } =
        await this.generateTwoFactorSecret(user);
      secret = generatedSecret;
    }

    const otpauthUrl = speakeasy.otpauthURL({
      secret,
      label: `mpXappointment (${user.email})`,
      encoding: 'base32',
    });

    return await qrcode.toBuffer(otpauthUrl);
  }
  async enableTwoFactor(
    user: User,
    token: string,
  ): Promise<{ message: string }> {
    const fetchedUser = await this.userRepository.findOneOrFail({
      where: { id: user.id },
    });

    if (!fetchedUser.twoFactorSecret) {
      throw new BadRequestException(
        'Two-factor authentication secret has not been generated yet.',
      );
    }

    if (fetchedUser.isTwoFactorEnabled) {
      throw new BadRequestException(
        'Two-factor authentication is already enabled.',
      );
    }

    const isValid = speakeasy.totp.verify({
      secret: fetchedUser.twoFactorSecret,
      encoding: 'base32',
      token,
      window: 1,
    });

    if (!isValid) {
      throw new BadRequestException('Invalid two-factor authentication code.');
    }

    await this.updateUser(user, { isTwoFactorEnabled: true });

    return {
      message: 'Two-factor authentication has been successfully enabled.',
    };
  }

  async disableTwoFactor(user: User): Promise<{ message: string }> {
    if (!user.isTwoFactorEnabled) {
      throw new BadRequestException(
        'Two-factor authentication is already disabled.',
      );
    }

    await this.updateUser(user, {
      isTwoFactorEnabled: false,
      twoFactorSecret: undefined,
    });

    return {
      message: 'Two-factor authentication has been successfully disabled.',
    };
  }
}
