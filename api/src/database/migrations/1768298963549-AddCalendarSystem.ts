import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddCalendarSystem1768298963549 implements MigrationInterface {
  name = 'AddCalendarSystem1768298963549';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "public"."calendar_members_role_enum" AS ENUM('owner', 'editor', 'viewer')`,
    );
    await queryRunner.query(
      `CREATE TABLE "calendar_members" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "role" "public"."calendar_members_role_enum" NOT NULL DEFAULT 'viewer', "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "deletedAt" TIMESTAMP WITH TIME ZONE, "calendarId" uuid, "userId" uuid, CONSTRAINT "PK_58861b1baef1c96fcd49917cea5" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_d2659a7939ab3a8ec7a37b764b" ON "calendar_members" ("calendarId", "role") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_0e7e38772690501bb6848c2d9a" ON "calendar_members" ("userId") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_946da9a1ec37fb7a803d80080f" ON "calendar_members" ("calendarId", "userId") WHERE "deletedAt" IS NULL`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."calendars_visibility_enum" AS ENUM('private', 'organization')`,
    );
    await queryRunner.query(
      `CREATE TABLE "calendars" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "name" character varying(100) NOT NULL, "description" character varying(500), "color" character varying(7), "visibility" "public"."calendars_visibility_enum" NOT NULL DEFAULT 'private', "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "deletedAt" TIMESTAMP WITH TIME ZONE, "organizationId" uuid, CONSTRAINT "PK_90dc0330e8ec9028e23c290dee8" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "calendar_members" ADD CONSTRAINT "FK_29b52714aaf03d00bcab451263b" FOREIGN KEY ("calendarId") REFERENCES "calendars"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "calendar_members" ADD CONSTRAINT "FK_0e7e38772690501bb6848c2d9af" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "calendars" ADD CONSTRAINT "FK_9be4abd3b506e5e76eaa5cad87e" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "calendars" DROP CONSTRAINT "FK_9be4abd3b506e5e76eaa5cad87e"`,
    );
    await queryRunner.query(
      `ALTER TABLE "calendar_members" DROP CONSTRAINT "FK_0e7e38772690501bb6848c2d9af"`,
    );
    await queryRunner.query(
      `ALTER TABLE "calendar_members" DROP CONSTRAINT "FK_29b52714aaf03d00bcab451263b"`,
    );
    await queryRunner.query(`DROP TABLE "calendars"`);
    await queryRunner.query(`DROP TYPE "public"."calendars_visibility_enum"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_946da9a1ec37fb7a803d80080f"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_0e7e38772690501bb6848c2d9a"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_d2659a7939ab3a8ec7a37b764b"`);
    await queryRunner.query(`DROP TABLE "calendar_members"`);
    await queryRunner.query(`DROP TYPE "public"."calendar_members_role_enum"`);
  }
}
