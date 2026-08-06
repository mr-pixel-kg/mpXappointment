import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddAllDayTimeKind1785933044306 implements MigrationInterface {
  name = 'AddAllDayTimeKind1785933044306';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "public"."appointments_timekind_enum" AS ENUM('timed', 'all_day')`,
    );
    await queryRunner.query(
      `ALTER TABLE "appointments" ADD "timeKind" "public"."appointments_timekind_enum" NOT NULL DEFAULT 'timed'`,
    );
    await queryRunner.query(`ALTER TABLE "appointments" ADD "startDate" date`);
    await queryRunner.query(`ALTER TABLE "appointments" ADD "endDate" date`);
    await queryRunner.query(
      `CREATE TYPE "public"."availability_overrides_time_kind_enum" AS ENUM('timed', 'all_day')`,
    );
    await queryRunner.query(
      `ALTER TABLE "availability_overrides" ADD "time_kind" "public"."availability_overrides_time_kind_enum" NOT NULL DEFAULT 'timed'`,
    );
    await queryRunner.query(`ALTER TABLE "availability_overrides" ADD "start_date" date`);
    await queryRunner.query(`ALTER TABLE "availability_overrides" ADD "end_date" date`);
    await queryRunner.query(`DROP INDEX "public"."IDX_0406c467feb9dad728209ffa11"`);
    await queryRunner.query(
      `ALTER TABLE "availability_overrides" ALTER COLUMN "start_at" DROP NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "availability_overrides" ALTER COLUMN "end_at" DROP NOT NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_0406c467feb9dad728209ffa11" ON "availability_overrides" ("calendar_id", "start_at", "end_at") `,
    );
    await queryRunner.query(
      `ALTER TABLE "appointments" ADD CONSTRAINT "CHK_appointments_time_kind_shape" CHECK (("timeKind" = 'timed' AND "startDate" IS NULL AND "endDate" IS NULL) OR ("timeKind" = 'all_day' AND "startDate" IS NOT NULL AND "endDate" IS NOT NULL AND "endDate" > "startDate"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "availability_overrides" ADD CONSTRAINT "CHK_availability_overrides_time_kind_shape" CHECK (("time_kind" = 'timed' AND "start_at" IS NOT NULL AND "end_at" IS NOT NULL AND "start_date" IS NULL AND "end_date" IS NULL) OR ("time_kind" = 'all_day' AND "start_at" IS NULL AND "end_at" IS NULL AND "start_date" IS NOT NULL AND "end_date" IS NOT NULL AND "end_date" > "start_date"))`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "availability_overrides" DROP CONSTRAINT "CHK_availability_overrides_time_kind_shape"`,
    );
    await queryRunner.query(
      `ALTER TABLE "appointments" DROP CONSTRAINT "CHK_appointments_time_kind_shape"`,
    );
    await queryRunner.query(`DROP INDEX "public"."IDX_0406c467feb9dad728209ffa11"`);
    await queryRunner.query(`DELETE FROM "availability_overrides" WHERE "time_kind" = 'all_day'`);
    await queryRunner.query(
      `ALTER TABLE "availability_overrides" ALTER COLUMN "end_at" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "availability_overrides" ALTER COLUMN "start_at" SET NOT NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_0406c467feb9dad728209ffa11" ON "availability_overrides" ("calendar_id", "end_at", "start_at") `,
    );
    await queryRunner.query(`ALTER TABLE "availability_overrides" DROP COLUMN "end_date"`);
    await queryRunner.query(`ALTER TABLE "availability_overrides" DROP COLUMN "start_date"`);
    await queryRunner.query(`ALTER TABLE "availability_overrides" DROP COLUMN "time_kind"`);
    await queryRunner.query(`DROP TYPE "public"."availability_overrides_time_kind_enum"`);
    await queryRunner.query(`ALTER TABLE "appointments" DROP COLUMN "endDate"`);
    await queryRunner.query(`ALTER TABLE "appointments" DROP COLUMN "startDate"`);
    await queryRunner.query(`ALTER TABLE "appointments" DROP COLUMN "timeKind"`);
    await queryRunner.query(`DROP TYPE "public"."appointments_timekind_enum"`);
  }
}
