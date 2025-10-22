import { MigrationInterface, QueryRunner } from 'typeorm';

export class FixCalendarOrgSlug1761159962733 implements MigrationInterface {
  name = 'FixCalendarOrgSlug1761159962733';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX "public"."IDX_f9d50d55bcfe2c4bf952b833e8"`,
    );
    await queryRunner.query(
      `ALTER TABLE "calendars" DROP CONSTRAINT "UQ_f9d50d55bcfe2c4bf952b833e83"`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_69add54b6c3070bee64ffb60e7" ON "calendars" ("organization_id", "slug") `,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX "public"."IDX_69add54b6c3070bee64ffb60e7"`,
    );
    await queryRunner.query(
      `ALTER TABLE "calendars" ADD CONSTRAINT "UQ_f9d50d55bcfe2c4bf952b833e83" UNIQUE ("slug")`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_f9d50d55bcfe2c4bf952b833e8" ON "calendars" ("slug") `,
    );
  }
}
