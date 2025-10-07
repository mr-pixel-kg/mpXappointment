import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  CreateDateColumn,
  UpdateDateColumn,
  JoinColumn,
  OneToOne,
} from 'typeorm';
import { Organization } from './organization.entity';
import { User } from '@/modules/users/entities/user.entity';
import { Exclude, Expose } from 'class-transformer';

@Entity('organization_profile_pictures')
export class OrganizationProfilePicture {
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
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @OneToOne(() => Organization, (organization) => organization.profilePicture, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'organization_id' })
  @Exclude()
  organization: Organization;

  @ManyToOne(() => User, { eager: false, nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'uploaded_by_id' })
  @Exclude()
  uploadedBy: User;

  @Expose()
  get url(): string | null {
    if (!this.organization?.id) {
      return null;
    }
    return `${process.env.API_URL}/organizations/${this.organization.id}/pfp/${this.id}`;
  }
}
