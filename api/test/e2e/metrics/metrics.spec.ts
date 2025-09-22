import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '@/app.module';
import { DataSource } from 'typeorm';

describe('MetricController (e2e)', () => {
  let app: INestApplication;
  let dataSource: DataSource;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();

    dataSource = app.get(DataSource);
  });

  afterAll(async () => {
    await app.close();

    if (dataSource?.isInitialized) {
      console.log('Closing');
      await dataSource.destroy(); // verhindert „offene Handles“
    }
  });

  it('/metrics/health (GET)', () => {
    return request(app.getHttpServer())
      .get('/metrics/health')
      .expect(200)
      .expect({
        status: 'healthy',
      });
  });
});
