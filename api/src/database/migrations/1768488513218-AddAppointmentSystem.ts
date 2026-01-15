import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddAppointmentSystem1768488513218 implements MigrationInterface {
  name = 'AddAppointmentSystem1768488513218';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "public"."form_members_role_enum" AS ENUM('owner', 'editor', 'viewer')`,
    );
    await queryRunner.query(
      `CREATE TABLE "form_members" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "role" "public"."form_members_role_enum" NOT NULL DEFAULT 'viewer', "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "deletedAt" TIMESTAMP WITH TIME ZONE, "formId" uuid, "userId" uuid, CONSTRAINT "PK_752cae7f89fe39e65659fb5273f" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_80fa5fbf35c515bbb89b2bc2fa" ON "form_members" ("formId", "role") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_3ade6aa5646dff6ea4ca69463b" ON "form_members" ("userId") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_fe4e325dc870b5de8bdc8e8791" ON "form_members" ("formId", "userId") WHERE "deletedAt" IS NULL`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."forms_visibility_enum" AS ENUM('private', 'organization')`,
    );
    await queryRunner.query(
      `CREATE TABLE "forms" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "name" character varying(100) NOT NULL, "slug" character varying(100) NOT NULL, "description" character varying(500), "visibility" "public"."forms_visibility_enum" NOT NULL DEFAULT 'private', "isActive" boolean NOT NULL DEFAULT true, "schema" jsonb, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "deletedAt" TIMESTAMP WITH TIME ZONE, "organizationId" uuid, CONSTRAINT "PK_ba062fd30b06814a60756f233da" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_793c4d30c7c073bfe1f10fd72a" ON "forms" ("organizationId", "slug") WHERE "deletedAt" IS NULL`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."appointments_status_enum" AS ENUM('pending', 'confirmed', 'cancelled')`,
    );
    await queryRunner.query(
      `CREATE TABLE "appointments" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "start" TIMESTAMP WITH TIME ZONE NOT NULL, "end" TIMESTAMP WITH TIME ZONE NOT NULL, "status" "public"."appointments_status_enum" NOT NULL DEFAULT 'pending', "attendeeInfo" jsonb, "cancellationReason" text, "cancelledAt" TIMESTAMP WITH TIME ZONE, "confirmedAt" TIMESTAMP WITH TIME ZONE, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "deletedAt" TIMESTAMP WITH TIME ZONE, "calendarId" uuid, "formSubmissionId" uuid, CONSTRAINT "REL_163b830e01b7deb21cc3932f15" UNIQUE ("formSubmissionId"), CONSTRAINT "PK_4a437a9a27e948726b8bb3e36ad" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_80160c35d0bd89ed3d6484e578" ON "appointments" ("calendarId", "start") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_3007a47d97a542e63b3308a69b" ON "appointments" ("status") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_0ea00dd1da0048ae6f62e8ea56" ON "appointments" ("start", "end") `,
    );
    await queryRunner.query(
      `CREATE TABLE "calendar_forms" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "slug" character varying(100) NOT NULL, "isActive" boolean NOT NULL DEFAULT true, "confirmationRequired" boolean NOT NULL DEFAULT false, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "deletedAt" TIMESTAMP WITH TIME ZONE, "calendarId" uuid, "formId" uuid, CONSTRAINT "PK_1119b3f745087defa4bcb8aaff1" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_abf753176bbc6c1b84716951c7" ON "calendar_forms" ("slug") WHERE "deletedAt" IS NULL`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_79d8fc74ca72388c9b7a362cbf" ON "calendar_forms" ("calendarId", "formId") WHERE "deletedAt" IS NULL`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."form_submissions_status_enum" AS ENUM('submitted', 'processing', 'completed', 'failed')`,
    );
    await queryRunner.query(
      `CREATE TABLE "form_submissions" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "data" jsonb NOT NULL, "extractedFields" jsonb, "metadata" jsonb, "status" "public"."form_submissions_status_enum" NOT NULL DEFAULT 'submitted', "submittedAt" TIMESTAMP WITH TIME ZONE, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "deletedAt" TIMESTAMP WITH TIME ZONE, "calendarFormId" uuid, CONSTRAINT "PK_fb6e1e9f26cda31c358a8a1530e" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_dd20469e1bae6936a70bb499d2" ON "form_submissions" ("calendarFormId") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_0c94c06a816cf713ff0ab1495e" ON "form_submissions" ("submittedAt") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_96af1eadb8d3f90ce2399fe551" ON "form_submissions" ("status") `,
    );
    await queryRunner.query(
      `CREATE TABLE "appointment_cancellation_tokens" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "token" character varying(64) NOT NULL, "expiresAt" TIMESTAMP WITH TIME ZONE, "isUsed" boolean NOT NULL DEFAULT false, "usedAt" TIMESTAMP WITH TIME ZONE, "reason" text, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "appointmentId" uuid, CONSTRAINT "UQ_8171dd086dd53a2615175cc9ac5" UNIQUE ("token"), CONSTRAINT "REL_23a3e2feb7da6d2aa62cc970d2" UNIQUE ("appointmentId"), CONSTRAINT "PK_70d0a37a9050ab3c8826e52fccd" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "appointment_confirmation_tokens" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "token" character varying(64) NOT NULL, "expiresAt" TIMESTAMP WITH TIME ZONE NOT NULL, "isUsed" boolean NOT NULL DEFAULT false, "usedAt" TIMESTAMP WITH TIME ZONE, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "appointmentId" uuid, CONSTRAINT "UQ_5ce0232f6127d6372d94f29c2a0" UNIQUE ("token"), CONSTRAINT "REL_e23fa10ad3e3271b3bb1810087" UNIQUE ("appointmentId"), CONSTRAINT "PK_4845994ff6f5ae1ab34a30a5c9a" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "form_members" ADD CONSTRAINT "FK_a5bb0f0e2f8c969d518fec64fa6" FOREIGN KEY ("formId") REFERENCES "forms"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "form_members" ADD CONSTRAINT "FK_3ade6aa5646dff6ea4ca69463bb" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "forms" ADD CONSTRAINT "FK_a87d8b0a565a009db5ae5a6bd3a" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "appointments" ADD CONSTRAINT "FK_d3ff65ff81f9694b328cf9e9a8c" FOREIGN KEY ("calendarId") REFERENCES "calendars"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "appointments" ADD CONSTRAINT "FK_163b830e01b7deb21cc3932f158" FOREIGN KEY ("formSubmissionId") REFERENCES "form_submissions"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "calendar_forms" ADD CONSTRAINT "FK_67e127e190111ba539e1d19347c" FOREIGN KEY ("calendarId") REFERENCES "calendars"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "calendar_forms" ADD CONSTRAINT "FK_d7b977be475dca630b17ee2d61e" FOREIGN KEY ("formId") REFERENCES "forms"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "form_submissions" ADD CONSTRAINT "FK_dd20469e1bae6936a70bb499d23" FOREIGN KEY ("calendarFormId") REFERENCES "calendar_forms"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "appointment_cancellation_tokens" ADD CONSTRAINT "FK_23a3e2feb7da6d2aa62cc970d22" FOREIGN KEY ("appointmentId") REFERENCES "appointments"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "appointment_confirmation_tokens" ADD CONSTRAINT "FK_e23fa10ad3e3271b3bb18100873" FOREIGN KEY ("appointmentId") REFERENCES "appointments"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "appointment_confirmation_tokens" DROP CONSTRAINT "FK_e23fa10ad3e3271b3bb18100873"`,
    );
    await queryRunner.query(
      `ALTER TABLE "appointment_cancellation_tokens" DROP CONSTRAINT "FK_23a3e2feb7da6d2aa62cc970d22"`,
    );
    await queryRunner.query(
      `ALTER TABLE "form_submissions" DROP CONSTRAINT "FK_dd20469e1bae6936a70bb499d23"`,
    );
    await queryRunner.query(
      `ALTER TABLE "calendar_forms" DROP CONSTRAINT "FK_d7b977be475dca630b17ee2d61e"`,
    );
    await queryRunner.query(
      `ALTER TABLE "calendar_forms" DROP CONSTRAINT "FK_67e127e190111ba539e1d19347c"`,
    );
    await queryRunner.query(
      `ALTER TABLE "appointments" DROP CONSTRAINT "FK_163b830e01b7deb21cc3932f158"`,
    );
    await queryRunner.query(
      `ALTER TABLE "appointments" DROP CONSTRAINT "FK_d3ff65ff81f9694b328cf9e9a8c"`,
    );
    await queryRunner.query(`ALTER TABLE "forms" DROP CONSTRAINT "FK_a87d8b0a565a009db5ae5a6bd3a"`);
    await queryRunner.query(
      `ALTER TABLE "form_members" DROP CONSTRAINT "FK_3ade6aa5646dff6ea4ca69463bb"`,
    );
    await queryRunner.query(
      `ALTER TABLE "form_members" DROP CONSTRAINT "FK_a5bb0f0e2f8c969d518fec64fa6"`,
    );
    await queryRunner.query(`DROP TABLE "appointment_confirmation_tokens"`);
    await queryRunner.query(`DROP TABLE "appointment_cancellation_tokens"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_96af1eadb8d3f90ce2399fe551"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_0c94c06a816cf713ff0ab1495e"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_dd20469e1bae6936a70bb499d2"`);
    await queryRunner.query(`DROP TABLE "form_submissions"`);
    await queryRunner.query(`DROP TYPE "public"."form_submissions_status_enum"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_79d8fc74ca72388c9b7a362cbf"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_abf753176bbc6c1b84716951c7"`);
    await queryRunner.query(`DROP TABLE "calendar_forms"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_0ea00dd1da0048ae6f62e8ea56"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_3007a47d97a542e63b3308a69b"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_80160c35d0bd89ed3d6484e578"`);
    await queryRunner.query(`DROP TABLE "appointments"`);
    await queryRunner.query(`DROP TYPE "public"."appointments_status_enum"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_793c4d30c7c073bfe1f10fd72a"`);
    await queryRunner.query(`DROP TABLE "forms"`);
    await queryRunner.query(`DROP TYPE "public"."forms_visibility_enum"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_fe4e325dc870b5de8bdc8e8791"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_3ade6aa5646dff6ea4ca69463b"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_80fa5fbf35c515bbb89b2bc2fa"`);
    await queryRunner.query(`DROP TABLE "form_members"`);
    await queryRunner.query(`DROP TYPE "public"."form_members_role_enum"`);
  }
}
