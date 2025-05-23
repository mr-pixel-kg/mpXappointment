import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  JoinColumn,
  OneToOne,
  AfterLoad,
  CreateDateColumn,
} from 'typeorm';
import { Organization } from '@/module/organizations/entities/organization.entity';

@Entity('organization_profile_pictures')
export class OrganizationPfp {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('bytea', { nullable: true, select: false })
  data: Buffer;

  @CreateDateColumn()
  createdAt: Date;

  @OneToOne(() => Organization, (organization) => organization.pfp, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'organization_id' })
  organization: Organization;

  url: string;

  @AfterLoad()
  generatePfpUrl() {
    const baseUrl = process.env.APP_BASE_URL;
    if (baseUrl && this.id) {
      this.url = `${baseUrl}/organizations/pfp/${this.id}`;
    }
  }
}
