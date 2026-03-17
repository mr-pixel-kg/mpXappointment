import { MigrationInterface, QueryRunner } from 'typeorm';

export class AllowMultipleFormsPerCalendar1773756703409 implements MigrationInterface {
  name = 'AllowMultipleFormsPerCalendar1773756703409';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "public"."IDX_2e5fb8011fca1ba8c9b26025fe"`);
    await queryRunner.query(
      `CREATE INDEX "IDX_2e5fb8011fca1ba8c9b26025fe" ON "calendar_forms" ("calendarId", "formId") `,
    );
    await queryRunner.query(`DROP INDEX "public"."IDX_cf3a35234a7daff8e65717b523"`);
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_cf3a35234a7daff8e65717b523" ON "calendar_forms" ("calendarId", "slug") `,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "public"."IDX_cf3a35234a7daff8e65717b523"`);
    await queryRunner.query(
      `CREATE INDEX "IDX_cf3a35234a7daff8e65717b523" ON "calendar_forms" ("slug") `,
    );
    await queryRunner.query(`DROP INDEX "public"."IDX_2e5fb8011fca1ba8c9b26025fe"`);
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_2e5fb8011fca1ba8c9b26025fe" ON "calendar_forms" ("calendarId", "formId") `,
    );
  }
}
