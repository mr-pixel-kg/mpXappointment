import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddCalendarAvatars1768391411519 implements MigrationInterface {
  name = 'AddCalendarAvatars1768391411519';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "public"."calendar_availability_schedules_dayofweek_enum" AS ENUM('sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday')`,
    );
    await queryRunner.query(
      `CREATE TABLE "calendar_availability_schedules" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "dayOfWeek" "public"."calendar_availability_schedules_dayofweek_enum" NOT NULL, "startTime" TIME NOT NULL, "endTime" TIME NOT NULL, "isActive" boolean NOT NULL DEFAULT true, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "deletedAt" TIMESTAMP WITH TIME ZONE, "calendarId" uuid, CONSTRAINT "PK_5b41879b887699d8d76d125b40f" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_d8493fbf8a85b0ffa3aae13fa5" ON "calendar_availability_schedules" ("calendarId", "dayOfWeek") `,
    );
    await queryRunner.query(`ALTER TABLE "calendars" ADD "slug" character varying(100) NOT NULL`);
    await queryRunner.query(`ALTER TABLE "calendars" ADD "isActive" boolean NOT NULL DEFAULT true`);
    await queryRunner.query(`ALTER TABLE "calendars" ADD "avatar_id" uuid`);
    await queryRunner.query(
      `ALTER TABLE "calendars" ADD CONSTRAINT "UQ_a77aeaab6c51976b17b4fa0e498" UNIQUE ("avatar_id")`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_b6bf9553dec66e48aea5f29f1b" ON "calendars" ("organizationId", "slug") WHERE "deletedAt" IS NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "calendars" ADD CONSTRAINT "FK_a77aeaab6c51976b17b4fa0e498" FOREIGN KEY ("avatar_id") REFERENCES "media"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "calendar_availability_schedules" ADD CONSTRAINT "FK_bf832a111c9056e33aa63f23b50" FOREIGN KEY ("calendarId") REFERENCES "calendars"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "calendar_availability_schedules" DROP CONSTRAINT "FK_bf832a111c9056e33aa63f23b50"`,
    );
    await queryRunner.query(
      `ALTER TABLE "calendars" DROP CONSTRAINT "FK_a77aeaab6c51976b17b4fa0e498"`,
    );
    await queryRunner.query(`DROP INDEX "public"."IDX_b6bf9553dec66e48aea5f29f1b"`);
    await queryRunner.query(
      `ALTER TABLE "calendars" DROP CONSTRAINT "UQ_a77aeaab6c51976b17b4fa0e498"`,
    );
    await queryRunner.query(`ALTER TABLE "calendars" DROP COLUMN "avatar_id"`);
    await queryRunner.query(`ALTER TABLE "calendars" DROP COLUMN "isActive"`);
    await queryRunner.query(`ALTER TABLE "calendars" DROP COLUMN "slug"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_d8493fbf8a85b0ffa3aae13fa5"`);
    await queryRunner.query(`DROP TABLE "calendar_availability_schedules"`);
    await queryRunner.query(`DROP TYPE "public"."calendar_availability_schedules_dayofweek_enum"`);
  }
}
