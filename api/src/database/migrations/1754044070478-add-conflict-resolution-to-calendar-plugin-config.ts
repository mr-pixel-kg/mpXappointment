import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddConflictResolutionToCalendarPluginConfig1754044070478
  implements MigrationInterface
{
  name = 'AddConflictResolutionToCalendarPluginConfig1754044070478';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "public"."calendar_plugin_configurations_conflict_resolution_enum" AS ENUM('error', 'ignore')`,
    );
    await queryRunner.query(
      `ALTER TABLE "calendar_plugin_configurations" ADD "conflict_resolution" "public"."calendar_plugin_configurations_conflict_resolution_enum" NOT NULL DEFAULT 'error'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "calendar_plugin_configurations" DROP COLUMN "conflict_resolution"`,
    );
    await queryRunner.query(
      `DROP TYPE "public"."calendar_plugin_configurations_conflict_resolution_enum"`,
    );
  }
}
