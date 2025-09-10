import { NestFactory } from '@nestjs/core';
import { AppModule } from '@/app.module';
import { NotificationSeeder } from './notification.seed';

async function bootstrap() {
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: ['error', 'warn'],
  });

  const seeder = app.get(NotificationSeeder);

  try {
    await seeder.run();
    console.log('Seeding completed.');
  } catch (err) {
    console.error('Seeding failed:', err);
  } finally {
    await app.close();
  }
}

bootstrap().catch((err) => {
  console.error('Unhandled error in bootstrap:', err);
});
