import { MigrationInterface, QueryRunner } from 'typeorm';

export class Init1752142963089 implements MigrationInterface {
  name = 'Init1752142963089';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "organization_profile_pictures" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "file_path" character varying NOT NULL, "file_name" character varying NOT NULL, "mime_type" character varying NOT NULL, "file_size" integer NOT NULL, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "organizationId" uuid, "uploaded_by_id" uuid, CONSTRAINT "REL_d1c0ff618ac362e04b8b56d17a" UNIQUE ("organizationId"), CONSTRAINT "PK_a0e8181b1d6b31eb1e5dbde8f31" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."contributor_role_enum" AS ENUM('creator', 'manager', 'contributor')`,
    );
    await queryRunner.query(
      `CREATE TABLE "contributor" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "role" "public"."contributor_role_enum", "calendarId" uuid, "membershipId" uuid, CONSTRAINT "UQ_45e8af72f91ea02b0d911210eef" UNIQUE ("calendarId", "membershipId"), CONSTRAINT "PK_816afef005b8100becacdeb6e58" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "time_segments" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "rrule" text NOT NULL, "startTime" TIME NOT NULL, "endTime" TIME NOT NULL, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), "calendarId" uuid, CONSTRAINT "PK_42116dbab7b88a9c01df0f6b404" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "appointments" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "start" TIMESTAMP NOT NULL, "end" TIMESTAMP NOT NULL, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), "calendarId" uuid, CONSTRAINT "PK_4a437a9a27e948726b8bb3e36ad" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "calendar_icons" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "file_path" character varying NOT NULL, "file_name" character varying NOT NULL, "mime_type" character varying NOT NULL, "file_size" integer NOT NULL, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "calendarId" uuid, "uploaded_by_id" uuid, CONSTRAINT "REL_f732a04fed26e095da07bccad7" UNIQUE ("calendarId"), CONSTRAINT "PK_7fbf4c22be884ed5df350d458db" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "calendars" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "allowedSlotSizes" integer array, "name" character varying(255) NOT NULL, "description" character varying, "isPublic" boolean NOT NULL DEFAULT false, "isActive" boolean NOT NULL DEFAULT false, "tags" text array, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), "iconId" uuid, "organizationId" uuid, CONSTRAINT "REL_3e741bbba7613081b08b26e9c6" UNIQUE ("iconId"), CONSTRAINT "PK_90dc0330e8ec9028e23c290dee8" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "organizations" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "name" character varying(255) NOT NULL, "description" text, "isActive" boolean NOT NULL DEFAULT true, "color" character varying(50), "plan" character varying(50) NOT NULL DEFAULT 'free', "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), "profilePictureId" uuid, CONSTRAINT "REL_4db83e481ba4c1c1b74eeb7674" UNIQUE ("profilePictureId"), CONSTRAINT "PK_6b031fcd0863e3f6b44230163f9" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_9b7ca6d30b94fef571cff87688" ON "organizations" ("name") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."memberships_role_enum" AS ENUM('owner', 'admin', 'member')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."memberships_status_enum" AS ENUM('pending', 'active', 'rejected', 'expired')`,
    );
    await queryRunner.query(
      `CREATE TABLE "memberships" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "organizationId" uuid NOT NULL, "role" "public"."memberships_role_enum" NOT NULL DEFAULT 'member', "status" "public"."memberships_status_enum" NOT NULL DEFAULT 'pending', "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), "acceptedAt" TIMESTAMP, "userId" uuid, "invitedBy" uuid, CONSTRAINT "UQ_64893eb3c6fcaeaaee71a4d0ae1" UNIQUE ("organizationId", "userId"), CONSTRAINT "PK_25d28bd932097a9e90495ede7b4" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_98d23786d647f0ccf477b3b286" ON "memberships" ("organizationId") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_d21660a7898c685513c5656702" ON "memberships" ("organizationId", "status") `,
    );
    await queryRunner.query(
      `CREATE TABLE "user_profile_pictures" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "file_path" character varying NOT NULL, "file_name" character varying NOT NULL, "mime_type" character varying NOT NULL, "file_size" integer NOT NULL, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "user_id" uuid NOT NULL, "uploaded_by_id" uuid, CONSTRAINT "REL_464d9ad86738142a25e1c5acce" UNIQUE ("user_id"), CONSTRAINT "PK_34906d9b7795e5bfe262873afb8" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."users_role_enum" AS ENUM('admin', 'user')`,
    );
    await queryRunner.query(
      `CREATE TABLE "users" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "firstName" character varying NOT NULL, "lastName" character varying NOT NULL, "email" character varying NOT NULL, "password" character varying NOT NULL, "role" "public"."users_role_enum" NOT NULL DEFAULT 'user', "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), "profilePictureId" uuid, CONSTRAINT "UQ_97672ac88f789774dd47f7c8be3" UNIQUE ("email"), CONSTRAINT "REL_f127c2c8d3618ee635c96c68c4" UNIQUE ("profilePictureId"), CONSTRAINT "PK_a3ffb1c0c8416b9fc6f907b7433" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "organization_profile_pictures" ADD CONSTRAINT "FK_d1c0ff618ac362e04b8b56d17a0" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "organization_profile_pictures" ADD CONSTRAINT "FK_6227dbfc53eb4a14408f8c466f7" FOREIGN KEY ("uploaded_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "contributor" ADD CONSTRAINT "FK_9be2f27d63d94a213eae3bcebfe" FOREIGN KEY ("calendarId") REFERENCES "calendars"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "contributor" ADD CONSTRAINT "FK_c9e4951e947f75b5df6ece8face" FOREIGN KEY ("membershipId") REFERENCES "memberships"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "time_segments" ADD CONSTRAINT "FK_9f515d9a1441c11ca743cb70375" FOREIGN KEY ("calendarId") REFERENCES "calendars"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "appointments" ADD CONSTRAINT "FK_d3ff65ff81f9694b328cf9e9a8c" FOREIGN KEY ("calendarId") REFERENCES "calendars"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "calendar_icons" ADD CONSTRAINT "FK_f732a04fed26e095da07bccad7e" FOREIGN KEY ("calendarId") REFERENCES "calendars"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "calendar_icons" ADD CONSTRAINT "FK_e9758d19bd5b4689b30c54fc134" FOREIGN KEY ("uploaded_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "calendars" ADD CONSTRAINT "FK_3e741bbba7613081b08b26e9c68" FOREIGN KEY ("iconId") REFERENCES "calendar_icons"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "calendars" ADD CONSTRAINT "FK_9be4abd3b506e5e76eaa5cad87e" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "organizations" ADD CONSTRAINT "FK_4db83e481ba4c1c1b74eeb7674f" FOREIGN KEY ("profilePictureId") REFERENCES "organization_profile_pictures"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "memberships" ADD CONSTRAINT "FK_187d573e43b2c2aa3960df20b78" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "memberships" ADD CONSTRAINT "FK_98d23786d647f0ccf477b3b2867" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "memberships" ADD CONSTRAINT "FK_46b58d308ce48c06c6dc37be099" FOREIGN KEY ("invitedBy") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_profile_pictures" ADD CONSTRAINT "FK_464d9ad86738142a25e1c5acce2" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_profile_pictures" ADD CONSTRAINT "FK_81517f4f4bf359b66821845dfa4" FOREIGN KEY ("uploaded_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "users" ADD CONSTRAINT "FK_f127c2c8d3618ee635c96c68c4b" FOREIGN KEY ("profilePictureId") REFERENCES "user_profile_pictures"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "users" DROP CONSTRAINT "FK_f127c2c8d3618ee635c96c68c4b"`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_profile_pictures" DROP CONSTRAINT "FK_81517f4f4bf359b66821845dfa4"`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_profile_pictures" DROP CONSTRAINT "FK_464d9ad86738142a25e1c5acce2"`,
    );
    await queryRunner.query(
      `ALTER TABLE "memberships" DROP CONSTRAINT "FK_46b58d308ce48c06c6dc37be099"`,
    );
    await queryRunner.query(
      `ALTER TABLE "memberships" DROP CONSTRAINT "FK_98d23786d647f0ccf477b3b2867"`,
    );
    await queryRunner.query(
      `ALTER TABLE "memberships" DROP CONSTRAINT "FK_187d573e43b2c2aa3960df20b78"`,
    );
    await queryRunner.query(
      `ALTER TABLE "organizations" DROP CONSTRAINT "FK_4db83e481ba4c1c1b74eeb7674f"`,
    );
    await queryRunner.query(
      `ALTER TABLE "calendars" DROP CONSTRAINT "FK_9be4abd3b506e5e76eaa5cad87e"`,
    );
    await queryRunner.query(
      `ALTER TABLE "calendars" DROP CONSTRAINT "FK_3e741bbba7613081b08b26e9c68"`,
    );
    await queryRunner.query(
      `ALTER TABLE "calendar_icons" DROP CONSTRAINT "FK_e9758d19bd5b4689b30c54fc134"`,
    );
    await queryRunner.query(
      `ALTER TABLE "calendar_icons" DROP CONSTRAINT "FK_f732a04fed26e095da07bccad7e"`,
    );
    await queryRunner.query(
      `ALTER TABLE "appointments" DROP CONSTRAINT "FK_d3ff65ff81f9694b328cf9e9a8c"`,
    );
    await queryRunner.query(
      `ALTER TABLE "time_segments" DROP CONSTRAINT "FK_9f515d9a1441c11ca743cb70375"`,
    );
    await queryRunner.query(
      `ALTER TABLE "contributor" DROP CONSTRAINT "FK_c9e4951e947f75b5df6ece8face"`,
    );
    await queryRunner.query(
      `ALTER TABLE "contributor" DROP CONSTRAINT "FK_9be2f27d63d94a213eae3bcebfe"`,
    );
    await queryRunner.query(
      `ALTER TABLE "organization_profile_pictures" DROP CONSTRAINT "FK_6227dbfc53eb4a14408f8c466f7"`,
    );
    await queryRunner.query(
      `ALTER TABLE "organization_profile_pictures" DROP CONSTRAINT "FK_d1c0ff618ac362e04b8b56d17a0"`,
    );
    await queryRunner.query(`DROP TABLE "users"`);
    await queryRunner.query(`DROP TYPE "public"."users_role_enum"`);
    await queryRunner.query(`DROP TABLE "user_profile_pictures"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_d21660a7898c685513c5656702"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_98d23786d647f0ccf477b3b286"`,
    );
    await queryRunner.query(`DROP TABLE "memberships"`);
    await queryRunner.query(`DROP TYPE "public"."memberships_status_enum"`);
    await queryRunner.query(`DROP TYPE "public"."memberships_role_enum"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_9b7ca6d30b94fef571cff87688"`,
    );
    await queryRunner.query(`DROP TABLE "organizations"`);
    await queryRunner.query(`DROP TABLE "calendars"`);
    await queryRunner.query(`DROP TABLE "calendar_icons"`);
    await queryRunner.query(`DROP TABLE "appointments"`);
    await queryRunner.query(`DROP TABLE "time_segments"`);
    await queryRunner.query(`DROP TABLE "contributor"`);
    await queryRunner.query(`DROP TYPE "public"."contributor_role_enum"`);
    await queryRunner.query(`DROP TABLE "organization_profile_pictures"`);
  }
}
