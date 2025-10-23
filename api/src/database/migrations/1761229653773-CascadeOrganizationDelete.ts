import { MigrationInterface, QueryRunner } from 'typeorm';

export class CascadeOrganizationDelete1761229653773
  implements MigrationInterface
{
  name = 'CascadeOrganizationDelete1761229653773';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "appointment_plugin_syncs" DROP CONSTRAINT "FK_851a26d0a1b40a06b63cf629409"`,
    );
    await queryRunner.query(
      `ALTER TABLE "appointment_plugin_syncs" ADD CONSTRAINT "FK_851a26d0a1b40a06b63cf629409" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "appointment_plugin_syncs" DROP CONSTRAINT "FK_851a26d0a1b40a06b63cf629409"`,
    );
    await queryRunner.query(
      `ALTER TABLE "appointment_plugin_syncs" ADD CONSTRAINT "FK_851a26d0a1b40a06b63cf629409" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }
}
