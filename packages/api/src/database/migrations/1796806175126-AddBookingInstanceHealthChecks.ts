import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddBookingInstanceHealthChecks1796806175126 implements MigrationInterface {
  name = 'AddBookingInstanceHealthChecks1796806175126';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "booking_instances" ADD "healthChecks" jsonb`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "booking_instances" DROP COLUMN "healthChecks"`);
  }
}
