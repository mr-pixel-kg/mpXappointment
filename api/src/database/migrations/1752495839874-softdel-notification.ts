import { MigrationInterface, QueryRunner } from 'typeorm';

export class SoftdelNotification1752495839874 implements MigrationInterface {
  name = 'SoftdelNotification1752495839874';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "notifications" ADD "deletedAt" TIMESTAMP`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "notifications" DROP COLUMN "deletedAt"`,
    );
  }
}
