import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './entities/user.entity';
import { UpdateUserDto } from './dto/update-user.dto';
import { PaginateQuery, paginate, Paginated } from 'nestjs-paginate';
import { Media } from '@/modules/media/entities/media.entity';
import { MediaService } from '@/modules/media/media.service';
import { PinoLogger, InjectPinoLogger } from 'nestjs-pino';
import sharp from 'sharp';

@Injectable()
export class UsersService {
  constructor(
    @InjectPinoLogger(UsersService.name)
    private readonly logger: PinoLogger,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly mediaService: MediaService,
  ) {}

  async findAll(query: PaginateQuery): Promise<Paginated<User>> {
    return paginate(query, this.userRepository, {
      sortableColumns: [
        'id',
        'firstName',
        'lastName',
        'email',
        'createdAt',
        'updatedAt',
      ],
      searchableColumns: ['firstName', 'lastName', 'email', 'id'],
      defaultSortBy: [['createdAt', 'DESC']],
      nullSort: 'last',
      select: [
        'id',
        'firstName',
        'lastName',
        'role',
        'email',
        'createdAt',
        'updatedAt',
      ],
    });
  }

  async findOne(id: string): Promise<User> {
    const user = await this.userRepository.findOne({ where: { id } });
    if (!user) throw new NotFoundException(`User with ID ${id} not found`);
    return user;
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.userRepository.findOne({ where: { email } });
  }

  async update(id: string, updateUserDto: UpdateUserDto): Promise<User> {
    const user = await this.findOne(id);
    const updated = Object.assign(user, updateUserDto);
    return this.userRepository.save(updated);
  }

  async remove(id: string): Promise<void> {
    const user = await this.findOne(id);

    if (user.profilePicture?.id) {
      try {
        await this.mediaService.delete(user.profilePicture.id);
        this.logger.info(
          `Deleted profile picture for user ${id}: ${user.profilePicture.id}`,
        );
      } catch (error) {
        this.logger.warn(
          `Failed to delete profile picture for user ${id}: ${error.message}`,
        );
      }
    }

    await this.userRepository.remove(user);
  }

  async updateUserPfp(
    userId: string,
    file: Express.Multer.File,
  ): Promise<Media> {
    const user = await this.userRepository.findOne({
      where: { id: userId },
    });

    if (!user) throw new NotFoundException('User not found');

    if (!file.mimetype.startsWith('image/')) {
      throw new BadRequestException('Only image files are allowed');
    }

    if (user.profilePicture?.id) {
      try {
        await this.mediaService.delete(user.profilePicture.id);
        this.logger.info(
          `Deleted old profile picture: ${user.profilePicture.id}`,
        );
      } catch (error) {
        this.logger.warn(
          `Failed to delete old profile picture: ${error.message}`,
        );
      }
    }

    const processedBuffer = await sharp(file.buffer)
      .resize(512, 512, { fit: 'cover' })
      .jpeg({ quality: 80 })
      .toBuffer();

    const processedFile: Express.Multer.File = {
      ...file,
      buffer: processedBuffer,
      mimetype: 'image/jpeg',
      originalname: file.originalname.replace(/\.[^.]+$/, '.jpeg'),
    };

    const filePath = `users/${userId}/pfp.jpeg`;

    const media = await this.mediaService.upload(
      processedFile,
      filePath,
      userId,
    );

    user.profilePicture = media;
    await this.userRepository.save(user);

    this.logger.info(`Updated profile picture for user ${userId}: ${media.id}`);

    return media;
  }
}
