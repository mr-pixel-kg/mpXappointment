import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AllowSharedMailTemplateLanguage1785915737384 implements MigrationInterface {
  name = 'AllowSharedMailTemplateLanguage1785915737384';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "UQ_mail_template_org_form_type_lang"`);

    await queryRunner.query(`
      ALTER TABLE "mail_templates" ALTER COLUMN "language" DROP NOT NULL
    `);

    await queryRunner.query(`
      CREATE UNIQUE INDEX "UQ_mail_template_form_language"
      ON "mail_templates" ("organization_id", "form_id", "templateType", "language")
      WHERE "form_id" IS NOT NULL AND "language" IS NOT NULL
    `);

    await queryRunner.query(`
      CREATE UNIQUE INDEX "UQ_mail_template_form_shared"
      ON "mail_templates" ("organization_id", "form_id", "templateType")
      WHERE "form_id" IS NOT NULL AND "language" IS NULL
    `);

    await queryRunner.query(`
      CREATE UNIQUE INDEX "UQ_mail_template_org_language"
      ON "mail_templates" ("organization_id", "templateType", "language")
      WHERE "form_id" IS NULL AND "language" IS NOT NULL
    `);

    await queryRunner.query(`
      CREATE UNIQUE INDEX "UQ_mail_template_org_shared"
      ON "mail_templates" ("organization_id", "templateType")
      WHERE "form_id" IS NULL AND "language" IS NULL
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DELETE FROM "mail_templates" WHERE "language" IS NULL`);

    await queryRunner.query(`DROP INDEX "UQ_mail_template_org_shared"`);
    await queryRunner.query(`DROP INDEX "UQ_mail_template_org_language"`);
    await queryRunner.query(`DROP INDEX "UQ_mail_template_form_shared"`);
    await queryRunner.query(`DROP INDEX "UQ_mail_template_form_language"`);

    await queryRunner.query(`
      ALTER TABLE "mail_templates" ALTER COLUMN "language" SET NOT NULL
    `);

    await queryRunner.query(`
      CREATE UNIQUE INDEX "UQ_mail_template_org_form_type_lang"
      ON "mail_templates" (
        "organization_id",
        COALESCE("form_id", '00000000-0000-0000-0000-000000000000'),
        "templateType",
        "language"
      )
    `);
  }
}
