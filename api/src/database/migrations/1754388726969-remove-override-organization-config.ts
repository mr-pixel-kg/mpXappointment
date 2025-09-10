import { MigrationInterface, QueryRunner } from 'typeorm';

export class RemoveOverrideOrganizationConfig1754388726969
  implements MigrationInterface
{
  name = 'RemoveOverrideOrganizationConfig1754388726969';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "calendar_plugin_configurations" DROP CONSTRAINT "FK_269f71972103f6ee67b39e9f730"`,
    );
    await queryRunner.query(
      `ALTER TABLE "calendar_plugin_configurations" DROP COLUMN "override_organization_config"`,
    );
    await queryRunner.query(
      `ALTER TABLE "calendar_plugin_configurations" DROP COLUMN "organization_plugin_config_id"`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "calendar_plugin_configurations" ADD "organization_plugin_config_id" uuid`,
    );
    await queryRunner.query(
      `ALTER TABLE "calendar_plugin_configurations" ADD "override_organization_config" boolean NOT NULL DEFAULT false`,
    );
    await queryRunner.query(
      `ALTER TABLE "calendar_plugin_configurations" ADD CONSTRAINT "FK_269f71972103f6ee67b39e9f730" FOREIGN KEY ("organization_plugin_config_id") REFERENCES "plugin_configurations"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }
}
