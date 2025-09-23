import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { AppModule } from '@/app.module';
import { OrganizationsService } from '@/modules/organizations/organizations.service';
import { CreateOrganizationDto } from '@/modules/organizations/dto/create-organization.dto';
import { faker } from '@faker-js/faker';
import { SignUpDto } from '@/modules/auth/dto/sign-up.dto';
import { AuthService } from '@/modules/auth/auth.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Organization } from '@/modules/organizations/entities/organization.entity';
import { Repository } from 'typeorm';

describe('Organization Module (e2e)', () => {
  let app: INestApplication;

  let organizationsService: OrganizationsService;
  let authService: AuthService;
  let organizationRepository: Repository<Organization>;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();

    organizationsService =
      moduleFixture.get<OrganizationsService>(OrganizationsService);
    authService = moduleFixture.get<AuthService>(AuthService);
    organizationRepository = moduleFixture.get(
      getRepositoryToken(Organization),
    );
  });

  afterAll(async () => {
    await app.close();
  });

  it('Create organization', async () => {
    // create user
    const user = await authService.signUp({
      firstName: faker.person.firstName(),
      lastName: faker.person.lastName(),
      email: faker.internet.email(),
      password: faker.internet.password(),
    } as SignUpDto);

    // create organization
    const org = await organizationsService.create(
      { name: 'mr. pixel KG', slug: 'mr-pixel' } as CreateOrganizationDto,
      user.id,
    );

    expect(org.name).toEqual('mr. pixel KG');
    expect(org.slug).toEqual('mr-pixel');

    const num = await organizationRepository.count();
    expect(num).toEqual(1);
  });
});
