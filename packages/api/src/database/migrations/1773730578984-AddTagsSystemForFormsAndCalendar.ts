import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddTagsSystemForFormsAndCalendar1773730578984 implements MigrationInterface {
  name = 'AddTagsSystemForFormsAndCalendar1773730578984';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "form_tags" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "formId" uuid, "tagId" uuid, CONSTRAINT "PK_9e4218bf28b362ad91bd7c417d8" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_db79c24ed0692f0d28f3683d78" ON "form_tags" ("formId", "tagId") `,
    );
    await queryRunner.query(
      `CREATE TABLE "calendar_tags" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "calendarId" uuid, "tagId" uuid, CONSTRAINT "PK_3668c9b82fbdb2173f1ecf67137" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_60990d38cf24f88699bab31da2" ON "calendar_tags" ("calendarId", "tagId") `,
    );
    await queryRunner.query(`CREATE TYPE "public"."tags_scope_enum" AS ENUM('calendar', 'form')`);
    await queryRunner.query(
      `CREATE TABLE "tags" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "name" character varying(100) NOT NULL, "description" character varying(500), "color" character varying(7), "scope" "public"."tags_scope_enum", "isGroup" boolean NOT NULL DEFAULT false, "position" integer NOT NULL DEFAULT '0', "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "organizationId" uuid, CONSTRAINT "PK_e7dc17249a1148a1970748eda99" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_f50516c8b811becc0a0d1985f5" ON "tags" ("organizationId", "isGroup", "position") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_826dc0fa70d58e5673cf1de946" ON "tags" ("organizationId", "name") `,
    );
    await queryRunner.query(
      `ALTER TABLE "form_tags" ADD CONSTRAINT "FK_1792ac91cafd348545517b01c27" FOREIGN KEY ("formId") REFERENCES "forms"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "form_tags" ADD CONSTRAINT "FK_ecb2fe9a78967f2fed1b1aee412" FOREIGN KEY ("tagId") REFERENCES "tags"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "calendar_tags" ADD CONSTRAINT "FK_6652d4fdc1d8f60c202ed59614b" FOREIGN KEY ("calendarId") REFERENCES "calendars"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "calendar_tags" ADD CONSTRAINT "FK_ee17b51a67d7c2053576454fb88" FOREIGN KEY ("tagId") REFERENCES "tags"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "tags" ADD CONSTRAINT "FK_94485bb2eb7f56ef8b787816607" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "tags" DROP CONSTRAINT "FK_94485bb2eb7f56ef8b787816607"`);
    await queryRunner.query(
      `ALTER TABLE "calendar_tags" DROP CONSTRAINT "FK_ee17b51a67d7c2053576454fb88"`,
    );
    await queryRunner.query(
      `ALTER TABLE "calendar_tags" DROP CONSTRAINT "FK_6652d4fdc1d8f60c202ed59614b"`,
    );
    await queryRunner.query(
      `ALTER TABLE "form_tags" DROP CONSTRAINT "FK_ecb2fe9a78967f2fed1b1aee412"`,
    );
    await queryRunner.query(
      `ALTER TABLE "form_tags" DROP CONSTRAINT "FK_1792ac91cafd348545517b01c27"`,
    );
    await queryRunner.query(`DROP INDEX "public"."IDX_826dc0fa70d58e5673cf1de946"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_f50516c8b811becc0a0d1985f5"`);
    await queryRunner.query(`DROP TABLE "tags"`);
    await queryRunner.query(`DROP TYPE "public"."tags_scope_enum"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_60990d38cf24f88699bab31da2"`);
    await queryRunner.query(`DROP TABLE "calendar_tags"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_db79c24ed0692f0d28f3683d78"`);
    await queryRunner.query(`DROP TABLE "form_tags"`);
  }
}
