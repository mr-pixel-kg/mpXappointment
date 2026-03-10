import { MigrationInterface, QueryRunner } from 'typeorm';

export class SplitBookingInstanceVersion1773134047852 implements MigrationInterface {
  name = 'SplitBookingInstanceVersion1773134047852';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "booking_instances" RENAME COLUMN "version" TO "instanceVersion"`,
    );
    await queryRunner.query(
      `ALTER TABLE "booking_instances" ADD "bookingModuleVersion" character varying(50) NOT NULL DEFAULT '0.0.0'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "booking_instances" DROP COLUMN "bookingModuleVersion"`);
    await queryRunner.query(
      `ALTER TABLE "booking_instances" RENAME COLUMN "instanceVersion" TO "version"`,
    );
  }
}
