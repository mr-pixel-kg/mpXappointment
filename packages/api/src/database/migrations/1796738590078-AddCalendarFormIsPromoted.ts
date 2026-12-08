import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddCalendarFormIsPromoted1796738590078 implements MigrationInterface {
  name = 'AddCalendarFormIsPromoted1796738590078';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "calendar_forms" ADD "isPromoted" boolean NOT NULL DEFAULT false`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "calendar_forms" DROP COLUMN "isPromoted"`);
  }
}
