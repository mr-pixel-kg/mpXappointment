import { MigrationInterface, QueryRunner } from 'typeorm';

export class PluginSyncLogAppointmentIdFix1759868560895
  implements MigrationInterface
{
  name = 'PluginSyncLogAppointmentIdFix1759868560895';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX "public"."IDX_6bfe36c08bee11619e45b9745d"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_a7bbe4d1228cbe70390dc00e14"`,
    );
    await queryRunner.query(
      `ALTER TABLE "plugin_sync_logs" DROP CONSTRAINT "FK_ecee28d6469be1a2fe02e92d9b1"`,
    );
    await queryRunner.query(
      `ALTER TABLE "plugin_sync_logs" DROP CONSTRAINT "FK_6bfe36c08bee11619e45b9745d5"`,
    );
    await queryRunner.query(
      `ALTER TABLE "plugin_sync_logs" DROP CONSTRAINT "FK_a7bbe4d1228cbe70390dc00e140"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_86d5db6ef4cfa2aca8fc186b69"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_0e79b1cf064fc8e545fc512577"`,
    );
    await queryRunner.query(
      `ALTER TABLE "plugin_sync_logs" ALTER COLUMN "plugin_config_id" DROP NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "plugin_sync_logs" ALTER COLUMN "organization_id" DROP NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "plugin_sync_logs" ALTER COLUMN "appointment_id" DROP NOT NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_0e79b1cf064fc8e545fc512577" ON "plugin_sync_logs" ("organization_id", "created_at") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_86d5db6ef4cfa2aca8fc186b69" ON "plugin_sync_logs" ("plugin_config_id", "created_at") `,
    );
    await queryRunner.query(
      `ALTER TABLE "plugin_sync_logs" ADD CONSTRAINT "FK_ecee28d6469be1a2fe02e92d9b1" FOREIGN KEY ("plugin_config_id") REFERENCES "plugin_configurations"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "plugin_sync_logs" ADD CONSTRAINT "FK_6bfe36c08bee11619e45b9745d5" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "plugin_sync_logs" ADD CONSTRAINT "FK_a7bbe4d1228cbe70390dc00e140" FOREIGN KEY ("appointment_id") REFERENCES "appointments"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "plugin_sync_logs" DROP CONSTRAINT "FK_a7bbe4d1228cbe70390dc00e140"`,
    );
    await queryRunner.query(
      `ALTER TABLE "plugin_sync_logs" DROP CONSTRAINT "FK_6bfe36c08bee11619e45b9745d5"`,
    );
    await queryRunner.query(
      `ALTER TABLE "plugin_sync_logs" DROP CONSTRAINT "FK_ecee28d6469be1a2fe02e92d9b1"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_86d5db6ef4cfa2aca8fc186b69"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_0e79b1cf064fc8e545fc512577"`,
    );
    await queryRunner.query(
      `ALTER TABLE "plugin_sync_logs" ALTER COLUMN "appointment_id" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "plugin_sync_logs" ALTER COLUMN "organization_id" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "plugin_sync_logs" ALTER COLUMN "plugin_config_id" SET NOT NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_0e79b1cf064fc8e545fc512577" ON "plugin_sync_logs" ("created_at", "organization_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_86d5db6ef4cfa2aca8fc186b69" ON "plugin_sync_logs" ("created_at", "plugin_config_id") `,
    );
    await queryRunner.query(
      `ALTER TABLE "plugin_sync_logs" ADD CONSTRAINT "FK_a7bbe4d1228cbe70390dc00e140" FOREIGN KEY ("appointment_id") REFERENCES "appointments"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "plugin_sync_logs" ADD CONSTRAINT "FK_6bfe36c08bee11619e45b9745d5" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "plugin_sync_logs" ADD CONSTRAINT "FK_ecee28d6469be1a2fe02e92d9b1" FOREIGN KEY ("plugin_config_id") REFERENCES "plugin_configurations"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_a7bbe4d1228cbe70390dc00e14" ON "plugin_sync_logs" ("appointment_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_6bfe36c08bee11619e45b9745d" ON "plugin_sync_logs" ("organization_id") `,
    );
  }
}
