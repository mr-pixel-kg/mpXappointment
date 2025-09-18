import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  CreateDateColumn,
  UpdateDateColumn,
  JoinColumn,
  OneToOne,
  Index,
} from 'typeorm';
import { User } from '@/modules/users/entities/user.entity';
import { Exclude, Expose } from 'class-transformer';

@Entity('user_profile_pictures')
@Index(['uploaded_by_id'])
export class UserProfilePicture {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'file_path' })
  @Exclude()
  filePath: string;

  @Column({ name: 'file_name' })
  fileName: string;

  @Column({ name: 'mime_type' })
  mimeType: string;

  @Column({ name: 'file_size' })
  fileSize: number;

  @CreateDateColumn({ name: 'created_at' })
  @Exclude()
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  @Exclude()
  updatedAt: Date;

  @Column({ name: 'user_id' })
  @Exclude()
  userId: string;

  @OneToOne(() => User, (user) => user.profilePicture, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'user_id' })
  @Exclude()
  user: User;

  @ManyToOne(() => User, { eager: false, onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'uploaded_by_id' })
  @Exclude()
  uploadedBy: User;

  @Expose()
  get url(): string {
    const baseUrl = process.env.API_BASE_URL?.replace(/\/$/, '') || '';
    return `${baseUrl}/users/${this.userId}/pfp/${this.id}`;
  }
}
