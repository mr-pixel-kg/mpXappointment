import { MigrationInterface, QueryRunner } from 'typeorm';

export class PluginSystem1753960920998 implements MigrationInterface {
  name = 'PluginSystem1753960920998';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "plugin_configurations" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "organization_id" character varying NOT NULL, "plugin_name" character varying NOT NULL, "plugin_version" character varying, "credentials" jsonb NOT NULL DEFAULT '{}', "settings" jsonb NOT NULL DEFAULT '{}', "metadata" jsonb DEFAULT '{}', "enabled" boolean NOT NULL DEFAULT true, "auto_sync" boolean NOT NULL DEFAULT true, "sync_interval_minutes" integer NOT NULL DEFAULT '60', "last_sync_at" TIMESTAMP, "last_error" character varying, "last_error_at" TIMESTAMP, "retry_count" integer NOT NULL DEFAULT '0', "max_retries" integer NOT NULL DEFAULT '3', "health_status" character varying NOT NULL DEFAULT 'unknown', "created_by" character varying, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_972d024372f68116633b1240ef9" UNIQUE ("organization_id", "plugin_name"), CONSTRAINT "PK_15158ce3d0507a5e6cb497183da" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_5e2d392be1034e947096996501" ON "plugin_configurations" ("organization_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_eb2e0c447a4c210d937a97122f" ON "plugin_configurations" ("organization_id", "enabled") `,
    );
    await queryRunner.query(
      `CREATE TABLE "plugin_sync_logs" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "plugin_config_id" uuid NOT NULL, "organization_id" character varying NOT NULL, "appointment_id" character varying NOT NULL, "external_id" character varying, "operation_type" character varying NOT NULL, "sync_status" character varying NOT NULL, "message" text, "errors" jsonb, "warnings" jsonb, "metadata" jsonb, "response_time_ms" integer, "retry_attempt" integer NOT NULL DEFAULT '0', "retry_after" TIMESTAMP, "created_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_e61a9db164dd19dbdb1e918de10" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_6bfe36c08bee11619e45b9745d" ON "plugin_sync_logs" ("organization_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_a7bbe4d1228cbe70390dc00e14" ON "plugin_sync_logs" ("appointment_id") `,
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
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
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
      `DROP INDEX "public"."IDX_a7bbe4d1228cbe70390dc00e14"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_6bfe36c08bee11619e45b9745d"`,
    );
    await queryRunner.query(`DROP TABLE "plugin_sync_logs"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_eb2e0c447a4c210d937a97122f"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_5e2d392be1034e947096996501"`,
    );
    await queryRunner.query(`DROP TABLE "plugin_configurations"`);
  }
}
