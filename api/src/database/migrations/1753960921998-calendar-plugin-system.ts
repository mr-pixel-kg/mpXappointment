import { MigrationInterface, QueryRunner } from 'typeorm';

export class CalendarPluginSystem1753960921998 implements MigrationInterface {
  name = 'CalendarPluginSystem1753960921998';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "calendar_plugin_configurations" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "calendar_id" character varying NOT NULL, "organization_id" character varying NOT NULL, "plugin_name" character varying NOT NULL, "plugin_version" character varying, "override_organization_config" boolean NOT NULL DEFAULT false, "organization_plugin_config_id" character varying, "credentials" jsonb NOT NULL DEFAULT '{}', "settings" jsonb NOT NULL DEFAULT '{}', "metadata" jsonb DEFAULT '{}', "enabled" boolean NOT NULL DEFAULT true, "auto_sync" boolean NOT NULL DEFAULT true, "sync_interval_minutes" integer NOT NULL DEFAULT '60', "last_sync_at" TIMESTAMP, "last_error" character varying, "last_error_at" TIMESTAMP, "retry_count" integer NOT NULL DEFAULT '0', "max_retries" integer NOT NULL DEFAULT '3', "health_status" character varying NOT NULL DEFAULT 'unknown', "created_by" character varying, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_calendar_plugin_configurations_calendar_id_plugin_name" UNIQUE ("calendar_id", "plugin_name"), CONSTRAINT "PK_calendar_plugin_configurations" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_calendar_plugin_configurations_calendar_id" ON "calendar_plugin_configurations" ("calendar_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_calendar_plugin_configurations_organization_id" ON "calendar_plugin_configurations" ("organization_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_calendar_plugin_configurations_calendar_id_enabled" ON "calendar_plugin_configurations" ("calendar_id", "enabled") `,
    );
    await queryRunner.query(
      `ALTER TABLE "calendar_plugin_configurations" ADD CONSTRAINT "FK_calendar_plugin_configurations_calendar_id" FOREIGN KEY ("calendar_id") REFERENCES "calendars"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "calendar_plugin_configurations" ADD CONSTRAINT "FK_calendar_plugin_configurations_organization_plugin_config_id" FOREIGN KEY ("organization_plugin_config_id") REFERENCES "plugin_configurations"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "calendar_plugin_configurations" DROP CONSTRAINT "FK_calendar_plugin_configurations_organization_plugin_config_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "calendar_plugin_configurations" DROP CONSTRAINT "FK_calendar_plugin_configurations_calendar_id"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_calendar_plugin_configurations_calendar_id_enabled"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_calendar_plugin_configurations_organization_id"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_calendar_plugin_configurations_calendar_id"`,
    );
    await queryRunner.query(`DROP TABLE "calendar_plugin_configurations"`);
  }
}
