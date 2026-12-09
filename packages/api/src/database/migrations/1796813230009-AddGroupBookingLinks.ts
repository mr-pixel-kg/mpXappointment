import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddGroupBookingLinks1796813230009 implements MigrationInterface {
  name = 'AddGroupBookingLinks1796813230009';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "group_booking_link_participants" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "position" integer NOT NULL DEFAULT '0', "linkId" uuid, "calendarId" uuid, CONSTRAINT "PK_055b4d552ed91114dd028e273b8" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_041f6fb83203c7a3d66e4b5a95" ON "group_booking_link_participants" ("calendarId") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_081a34d7857ead1331131ec1dc" ON "group_booking_link_participants" ("linkId", "calendarId") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."group_booking_links_titlemode_enum" AS ENUM('auto', 'custom')`,
    );
    await queryRunner.query(
      `CREATE TABLE "group_booking_links" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "token" character varying(16) NOT NULL, "titleMode" "public"."group_booking_links_titlemode_enum" NOT NULL DEFAULT 'auto', "customTitle" character varying(200), "description" character varying(500), "showAvatars" boolean NOT NULL DEFAULT true, "bookingCount" integer NOT NULL DEFAULT '0', "lastBookedAt" TIMESTAMP WITH TIME ZONE, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "deletedAt" TIMESTAMP WITH TIME ZONE, "organizationId" uuid, "hostCalendarFormId" uuid, "createdById" uuid, CONSTRAINT "UQ_6eeb16669ec6477badf0ca008f5" UNIQUE ("token"), CONSTRAINT "PK_5c43ea856fe47d4848613d12519" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_c5afb4a91a4844ebce46d339ee" ON "group_booking_links" ("organizationId", "createdAt") `,
    );
    await queryRunner.query(
      `CREATE TABLE "appointment_groups" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "hostSyncConnected" boolean NOT NULL DEFAULT false, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "organizationId" uuid, "groupBookingLinkId" uuid, "hostCalendarId" uuid, CONSTRAINT "PK_035fd30417f8a4393c6c0d42c05" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."appointments_grouprole_enum" AS ENUM('host', 'participant')`,
    );
    await queryRunner.query(
      `ALTER TABLE "appointments" ADD "groupRole" "public"."appointments_grouprole_enum"`,
    );
    await queryRunner.query(`ALTER TABLE "appointments" ADD "groupId" uuid`);
    await queryRunner.query(
      `ALTER TABLE "appointments" DROP CONSTRAINT "FK_163b830e01b7deb21cc3932f158"`,
    );
    await queryRunner.query(
      `ALTER TABLE "appointments" DROP CONSTRAINT "REL_163b830e01b7deb21cc3932f15"`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_163b830e01b7deb21cc3932f15" ON "appointments" ("formSubmissionId") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_2f1a812466fb0e46aa5f813055" ON "appointments" ("groupId") `,
    );
    await queryRunner.query(
      `ALTER TABLE "appointments" ADD CONSTRAINT "CHK_appointments_group_shape" CHECK (("groupId" IS NULL AND "groupRole" IS NULL) OR ("groupId" IS NOT NULL AND "groupRole" IS NOT NULL))`,
    );
    await queryRunner.query(
      `ALTER TABLE "group_booking_link_participants" ADD CONSTRAINT "FK_b4ecac0b8407e7918ba74161497" FOREIGN KEY ("linkId") REFERENCES "group_booking_links"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "group_booking_link_participants" ADD CONSTRAINT "FK_041f6fb83203c7a3d66e4b5a953" FOREIGN KEY ("calendarId") REFERENCES "calendars"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "group_booking_links" ADD CONSTRAINT "FK_9baa3fa2b7fc873b94383eecc5e" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "group_booking_links" ADD CONSTRAINT "FK_3083d761ed9ea5654faa88c03dd" FOREIGN KEY ("hostCalendarFormId") REFERENCES "calendar_forms"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "group_booking_links" ADD CONSTRAINT "FK_a26b49c647be092052cd5b5b947" FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "appointment_groups" ADD CONSTRAINT "FK_8c4a76b7a289991eae377599dcb" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "appointment_groups" ADD CONSTRAINT "FK_3e1e5b71475aa7ac6cfeecd383f" FOREIGN KEY ("groupBookingLinkId") REFERENCES "group_booking_links"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "appointment_groups" ADD CONSTRAINT "FK_6798440d4462cc7b444bab1f7a8" FOREIGN KEY ("hostCalendarId") REFERENCES "calendars"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "appointments" ADD CONSTRAINT "FK_163b830e01b7deb21cc3932f158" FOREIGN KEY ("formSubmissionId") REFERENCES "form_submissions"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "appointments" ADD CONSTRAINT "FK_2f1a812466fb0e46aa5f813055d" FOREIGN KEY ("groupId") REFERENCES "appointment_groups"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "appointments" DROP CONSTRAINT "FK_2f1a812466fb0e46aa5f813055d"`,
    );
    await queryRunner.query(
      `ALTER TABLE "appointments" DROP CONSTRAINT "FK_163b830e01b7deb21cc3932f158"`,
    );
    await queryRunner.query(
      `ALTER TABLE "appointment_groups" DROP CONSTRAINT "FK_6798440d4462cc7b444bab1f7a8"`,
    );
    await queryRunner.query(
      `ALTER TABLE "appointment_groups" DROP CONSTRAINT "FK_3e1e5b71475aa7ac6cfeecd383f"`,
    );
    await queryRunner.query(
      `ALTER TABLE "appointment_groups" DROP CONSTRAINT "FK_8c4a76b7a289991eae377599dcb"`,
    );
    await queryRunner.query(
      `ALTER TABLE "group_booking_links" DROP CONSTRAINT "FK_a26b49c647be092052cd5b5b947"`,
    );
    await queryRunner.query(
      `ALTER TABLE "group_booking_links" DROP CONSTRAINT "FK_3083d761ed9ea5654faa88c03dd"`,
    );
    await queryRunner.query(
      `ALTER TABLE "group_booking_links" DROP CONSTRAINT "FK_9baa3fa2b7fc873b94383eecc5e"`,
    );
    await queryRunner.query(
      `ALTER TABLE "group_booking_link_participants" DROP CONSTRAINT "FK_041f6fb83203c7a3d66e4b5a953"`,
    );
    await queryRunner.query(
      `ALTER TABLE "group_booking_link_participants" DROP CONSTRAINT "FK_b4ecac0b8407e7918ba74161497"`,
    );
    await queryRunner.query(
      `ALTER TABLE "appointments" DROP CONSTRAINT "CHK_appointments_group_shape"`,
    );
    await queryRunner.query(`DROP INDEX "public"."IDX_2f1a812466fb0e46aa5f813055"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_163b830e01b7deb21cc3932f15"`);
    await queryRunner.query(
      `ALTER TABLE "appointments" ADD CONSTRAINT "REL_163b830e01b7deb21cc3932f15" UNIQUE ("formSubmissionId")`,
    );
    await queryRunner.query(
      `ALTER TABLE "appointments" ADD CONSTRAINT "FK_163b830e01b7deb21cc3932f158" FOREIGN KEY ("formSubmissionId") REFERENCES "form_submissions"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(`ALTER TABLE "appointments" DROP COLUMN "groupId"`);
    await queryRunner.query(`ALTER TABLE "appointments" DROP COLUMN "groupRole"`);
    await queryRunner.query(`DROP TYPE "public"."appointments_grouprole_enum"`);
    await queryRunner.query(`DROP TABLE "appointment_groups"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_c5afb4a91a4844ebce46d339ee"`);
    await queryRunner.query(`DROP TABLE "group_booking_links"`);
    await queryRunner.query(`DROP TYPE "public"."group_booking_links_titlemode_enum"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_081a34d7857ead1331131ec1dc"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_041f6fb83203c7a3d66e4b5a95"`);
    await queryRunner.query(`DROP TABLE "group_booking_link_participants"`);
  }
}
