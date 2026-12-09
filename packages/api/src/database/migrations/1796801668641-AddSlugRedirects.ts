import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddSlugRedirects1796801668641 implements MigrationInterface {
  name = 'AddSlugRedirects1796801668641';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "public"."slug_redirects_segment_enum" AS ENUM('organization', 'calendar', 'booking_form')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."slug_redirects_origin_enum" AS ENUM('auto', 'manual')`,
    );
    await queryRunner.query(
      `CREATE TABLE "slug_redirects" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "segment" "public"."slug_redirects_segment_enum" NOT NULL, "sourceSlug" character varying(100) NOT NULL, "origin" "public"."slug_redirects_origin_enum" NOT NULL DEFAULT 'auto', "isActive" boolean NOT NULL DEFAULT true, "hitCount" integer NOT NULL DEFAULT '0', "lastHitAt" TIMESTAMP WITH TIME ZONE, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "organizationId" uuid NOT NULL, "scopeCalendarId" uuid, "targetCalendarId" uuid, "targetCalendarFormId" uuid, "targetFormId" uuid, "createdById" uuid, CONSTRAINT "CHK_slug_redirects_target" CHECK (("segment" = 'organization' AND "scopeCalendarId" IS NULL AND "targetCalendarId" IS NULL AND "targetCalendarFormId" IS NULL AND "targetFormId" IS NULL) OR ("segment" = 'calendar' AND "scopeCalendarId" IS NULL AND "targetCalendarId" IS NOT NULL AND "targetCalendarFormId" IS NULL AND "targetFormId" IS NULL) OR ("segment" = 'booking_form' AND "targetCalendarId" IS NULL AND (("targetCalendarFormId" IS NOT NULL AND "targetFormId" IS NULL AND "scopeCalendarId" IS NOT NULL) OR ("targetFormId" IS NOT NULL AND "targetCalendarFormId" IS NULL AND "scopeCalendarId" IS NULL)))), CONSTRAINT "PK_e5a1e520af58c4c7f13755fa183" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_slug_redirects_booking_form_in_organization" ON "slug_redirects" ("organizationId", "sourceSlug") WHERE "segment" = 'booking_form' AND "scopeCalendarId" IS NULL`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_slug_redirects_booking_form_in_calendar" ON "slug_redirects" ("scopeCalendarId", "sourceSlug") WHERE "segment" = 'booking_form' AND "scopeCalendarId" IS NOT NULL`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_slug_redirects_calendar" ON "slug_redirects" ("organizationId", "sourceSlug") WHERE "segment" = 'calendar'`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_slug_redirects_organization" ON "slug_redirects" ("sourceSlug") WHERE "segment" = 'organization'`,
    );
    await queryRunner.query(
      `ALTER TABLE "slug_redirects" ADD CONSTRAINT "FK_ecdd15b541a612c6707bd1003fc" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "slug_redirects" ADD CONSTRAINT "FK_c5b7630ad3e4ebce30ff4f2a447" FOREIGN KEY ("scopeCalendarId") REFERENCES "calendars"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "slug_redirects" ADD CONSTRAINT "FK_dd45eaa8a019f4ac6558a9e2ae2" FOREIGN KEY ("targetCalendarId") REFERENCES "calendars"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "slug_redirects" ADD CONSTRAINT "FK_5b7aaf166a4ad8ba03d1b50c6c1" FOREIGN KEY ("targetCalendarFormId") REFERENCES "calendar_forms"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "slug_redirects" ADD CONSTRAINT "FK_eae9814bb316cb83b902c3c04e4" FOREIGN KEY ("targetFormId") REFERENCES "forms"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "slug_redirects" ADD CONSTRAINT "FK_f3f2266bf848354bdd59cd4fc67" FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "slug_redirects" DROP CONSTRAINT "FK_f3f2266bf848354bdd59cd4fc67"`,
    );
    await queryRunner.query(
      `ALTER TABLE "slug_redirects" DROP CONSTRAINT "FK_eae9814bb316cb83b902c3c04e4"`,
    );
    await queryRunner.query(
      `ALTER TABLE "slug_redirects" DROP CONSTRAINT "FK_5b7aaf166a4ad8ba03d1b50c6c1"`,
    );
    await queryRunner.query(
      `ALTER TABLE "slug_redirects" DROP CONSTRAINT "FK_dd45eaa8a019f4ac6558a9e2ae2"`,
    );
    await queryRunner.query(
      `ALTER TABLE "slug_redirects" DROP CONSTRAINT "FK_c5b7630ad3e4ebce30ff4f2a447"`,
    );
    await queryRunner.query(
      `ALTER TABLE "slug_redirects" DROP CONSTRAINT "FK_ecdd15b541a612c6707bd1003fc"`,
    );
    await queryRunner.query(`DROP INDEX "public"."UQ_slug_redirects_organization"`);
    await queryRunner.query(`DROP INDEX "public"."UQ_slug_redirects_calendar"`);
    await queryRunner.query(`DROP INDEX "public"."UQ_slug_redirects_booking_form_in_calendar"`);
    await queryRunner.query(`DROP INDEX "public"."UQ_slug_redirects_booking_form_in_organization"`);
    await queryRunner.query(`DROP TABLE "slug_redirects"`);
    await queryRunner.query(`DROP TYPE "public"."slug_redirects_origin_enum"`);
    await queryRunner.query(`DROP TYPE "public"."slug_redirects_segment_enum"`);
  }
}
