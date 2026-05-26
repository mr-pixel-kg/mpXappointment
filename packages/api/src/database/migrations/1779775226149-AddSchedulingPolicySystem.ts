import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddSchedulingPolicySystem1779775226149 implements MigrationInterface {
  name = 'AddSchedulingPolicySystem1779775226149';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "calendar_forms" ADD "bufferBeforeMin" integer`);
    await queryRunner.query(`ALTER TABLE "calendar_forms" ADD "bufferAfterMin" integer`);
    await queryRunner.query(`ALTER TABLE "calendar_forms" ADD "minBookingNoticeMin" integer`);
    await queryRunner.query(`ALTER TABLE "calendar_forms" ADD "maxAdvanceBookingDays" integer`);
    await queryRunner.query(`ALTER TABLE "calendar_forms" ADD "allowCancellation" boolean`);
    await queryRunner.query(`ALTER TABLE "calendar_forms" ADD "cancellationCutoffMin" integer`);
    await queryRunner.query(
      `ALTER TABLE "calendars" ADD "bufferBeforeMin" integer NOT NULL DEFAULT '0'`,
    );
    await queryRunner.query(
      `ALTER TABLE "calendars" ADD "bufferAfterMin" integer NOT NULL DEFAULT '0'`,
    );
    await queryRunner.query(
      `ALTER TABLE "calendars" ADD "minBookingNoticeMin" integer NOT NULL DEFAULT '0'`,
    );
    await queryRunner.query(`ALTER TABLE "calendars" ADD "maxAdvanceBookingDays" integer`);
    await queryRunner.query(
      `ALTER TABLE "calendars" ADD "allowCancellation" boolean NOT NULL DEFAULT true`,
    );
    await queryRunner.query(`ALTER TABLE "calendars" ADD "cancellationCutoffMin" integer`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "calendars" DROP COLUMN "cancellationCutoffMin"`);
    await queryRunner.query(`ALTER TABLE "calendars" DROP COLUMN "allowCancellation"`);
    await queryRunner.query(`ALTER TABLE "calendars" DROP COLUMN "maxAdvanceBookingDays"`);
    await queryRunner.query(`ALTER TABLE "calendars" DROP COLUMN "minBookingNoticeMin"`);
    await queryRunner.query(`ALTER TABLE "calendars" DROP COLUMN "bufferAfterMin"`);
    await queryRunner.query(`ALTER TABLE "calendars" DROP COLUMN "bufferBeforeMin"`);
    await queryRunner.query(`ALTER TABLE "calendar_forms" DROP COLUMN "cancellationCutoffMin"`);
    await queryRunner.query(`ALTER TABLE "calendar_forms" DROP COLUMN "allowCancellation"`);
    await queryRunner.query(`ALTER TABLE "calendar_forms" DROP COLUMN "maxAdvanceBookingDays"`);
    await queryRunner.query(`ALTER TABLE "calendar_forms" DROP COLUMN "minBookingNoticeMin"`);
    await queryRunner.query(`ALTER TABLE "calendar_forms" DROP COLUMN "bufferAfterMin"`);
    await queryRunner.query(`ALTER TABLE "calendar_forms" DROP COLUMN "bufferBeforeMin"`);
  }
}
