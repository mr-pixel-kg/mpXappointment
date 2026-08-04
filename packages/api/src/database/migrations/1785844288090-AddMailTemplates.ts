import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AddMailTemplates1785844288090 implements MigrationInterface {
  name = 'AddMailTemplates1785844288090';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TYPE "mail_template_type_enum" AS ENUM (
        'appointment_created',
        'appointment_confirmed',
        'appointment_cancelled',
        'appointment_owner_notification'
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "mail_templates" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "organization_id" uuid NOT NULL,
        "form_id" uuid,
        "templateType" "mail_template_type_enum" NOT NULL,
        "language" character varying(5) NOT NULL,
        "subjectTemplate" character varying(500),
        "body" text NOT NULL,
        "isActive" boolean NOT NULL DEFAULT true,
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_mail_templates" PRIMARY KEY ("id")
      )
    `);

    await queryRunner.query(`
      CREATE UNIQUE INDEX "UQ_mail_template_org_form_type_lang"
      ON "mail_templates" ("organization_id", COALESCE("form_id", '00000000-0000-0000-0000-000000000000'), "templateType", "language")
    `);

    await queryRunner.query(`
      ALTER TABLE "mail_templates"
      ADD CONSTRAINT "FK_mail_templates_organization"
      FOREIGN KEY ("organization_id") REFERENCES "organizations"("id")
      ON DELETE CASCADE ON UPDATE NO ACTION
    `);

    await queryRunner.query(`
      ALTER TABLE "mail_templates"
      ADD CONSTRAINT "FK_mail_templates_form"
      FOREIGN KEY ("form_id") REFERENCES "forms"("id")
      ON DELETE CASCADE ON UPDATE NO ACTION
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "mail_templates" DROP CONSTRAINT "FK_mail_templates_form"`,
    );
    await queryRunner.query(
      `ALTER TABLE "mail_templates" DROP CONSTRAINT "FK_mail_templates_organization"`,
    );
    await queryRunner.query(`DROP INDEX "UQ_mail_template_org_form_type_lang"`);
    await queryRunner.query(`DROP TABLE "mail_templates"`);
    await queryRunner.query(`DROP TYPE "mail_template_type_enum"`);
  }
}
