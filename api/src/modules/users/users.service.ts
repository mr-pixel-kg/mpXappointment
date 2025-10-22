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
import sharp from 'sharp';
import { UserProfilePicture } from '@/modules/users/entities/user-pfp.entity';
import { FileStorageService } from '@/file-storage/file-storage.service';
import { PinoLogger, InjectPinoLogger } from 'nestjs-pino';

@Injectable()
export class UsersService {
  constructor(
    @InjectPinoLogger(UsersService.name)
    private readonly logger: PinoLogger,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(UserProfilePicture)
    private readonly userProfilePictureRepository: Repository<UserProfilePicture>,
    private readonly fileStorageService: FileStorageService,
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
    await this.userRepository.remove(user);
  }

  async updateUserPfp(
    userId: string,
    file: Express.Multer.File,
  ): Promise<UserProfilePicture> {
    const user = await this.userRepository.findOne({
      where: { id: userId },
      relations: ['profilePicture', 'profilePicture.user'],
    });

    if (!user) throw new NotFoundException('User not found');

    if (!file.mimetype.startsWith('image/')) {
      throw new BadRequestException('Only image files are allowed');
    }

    const processedBuffer = await sharp(file.buffer)
      .resize(512, 512, { fit: 'cover' })
      .jpeg({ quality: 80 })
      .toBuffer();

    const filePath = `users/${userId}/pfp.jpeg`;

    if (user.profilePicture) {
      try {
        await this.fileStorageService.deleteFile(user.profilePicture.filePath);
      } catch (err) {
        this.logger.warn(`Failed to delete old MinIO file: ${err.message}`);
      }

      await this.userProfilePictureRepository.remove(user.profilePicture);
    }

    await this.fileStorageService.uploadFile(
      filePath,
      processedBuffer,
      'image/jpeg',
    );

    const newPfp = this.userProfilePictureRepository.create({
      filePath,
      fileName: file.originalname,
      mimeType: 'image/jpeg',
      fileSize: processedBuffer.length,
      uploadedBy: { id: userId },
      user: { id: userId },
    });

    await this.userProfilePictureRepository.save(newPfp);

    user.profilePicture = newPfp;
    await this.userRepository.save(user);

    return newPfp;
  }

  async getUserPfp(userId: string, pfpId: string): Promise<UserProfilePicture> {
    const pfp = await this.userProfilePictureRepository.findOne({
      where: {
        id: pfpId,
        user: { id: userId },
      },
      relations: ['user'],
    });

    if (!pfp) throw new NotFoundException('Profile picture not found');
    return pfp;
  }

  getProfilePictureStream(filePath: string) {
    return this.fileStorageService.getFile(filePath);
  }
}
