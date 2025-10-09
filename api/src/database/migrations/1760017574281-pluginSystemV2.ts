import { MigrationInterface, QueryRunner } from 'typeorm';

export class PluginSystemV21760017574281 implements MigrationInterface {
  name = 'PluginSystemV21760017574281';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Drop old plugin system tables and their constraints
    await queryRunner.query(
      `ALTER TABLE "plugin_sync_logs" DROP CONSTRAINT IF EXISTS "FK_a7bbe4d1228cbe70390dc00e140"`,
    );
    await queryRunner.query(
      `ALTER TABLE "plugin_sync_logs" DROP CONSTRAINT IF EXISTS "FK_6bfe36c08bee11619e45b9745d5"`,
    );
    await queryRunner.query(
      `ALTER TABLE "plugin_sync_logs" DROP CONSTRAINT IF EXISTS "FK_ecee28d6469be1a2fe02e92d9b1"`,
    );
    await queryRunner.query(
      `ALTER TABLE "plugin_configurations" DROP CONSTRAINT IF EXISTS "FK_285182b5cd98b38074b88002aa1"`,
    );
    await queryRunner.query(
      `ALTER TABLE "plugin_configurations" DROP CONSTRAINT IF EXISTS "FK_5e2d392be1034e9470969965018"`,
    );
    await queryRunner.query(
      `ALTER TABLE "calendar_plugin_configurations" DROP CONSTRAINT IF EXISTS "FK_57e47fb209698961db1e1cdbb7c"`,
    );

    // Drop indexes
    await queryRunner.query(
      `DROP INDEX IF EXISTS "public"."IDX_86d5db6ef4cfa2aca8fc186b69"`,
    );
    await queryRunner.query(
      `DROP INDEX IF EXISTS "public"."IDX_0e79b1cf064fc8e545fc512577"`,
    );
    await queryRunner.query(
      `DROP INDEX IF EXISTS "public"."IDX_a7bbe4d1228cbe70390dc00e14"`,
    );
    await queryRunner.query(
      `DROP INDEX IF EXISTS "public"."IDX_6bfe36c08bee11619e45b9745d"`,
    );
    await queryRunner.query(
      `DROP INDEX IF EXISTS "public"."IDX_eb2e0c447a4c210d937a97122f"`,
    );
    await queryRunner.query(
      `DROP INDEX IF EXISTS "public"."IDX_5e2d392be1034e947096996501"`,
    );
    await queryRunner.query(
      `DROP INDEX IF EXISTS "public"."IDX_ce7b01811f64876b64e67fac1d"`,
    );
    await queryRunner.query(
      `DROP INDEX IF EXISTS "public"."IDX_af798b1c8dfdaea7dfd164efc3"`,
    );
    await queryRunner.query(
      `DROP INDEX IF EXISTS "public"."IDX_57e47fb209698961db1e1cdbb7"`,
    );

    // Drop old plugin tables
    await queryRunner.query(`DROP TABLE IF EXISTS "plugin_sync_logs"`);
    await queryRunner.query(
      `DROP TABLE IF EXISTS "calendar_plugin_configurations"`,
    );
    await queryRunner.query(`DROP TABLE IF EXISTS "plugin_configurations"`);

    // Create new plugin system tables
    await queryRunner.query(
      `CREATE TABLE "plugin_storage" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "scope" character varying NOT NULL, "key" character varying NOT NULL, "value" jsonb, "expiresAt" TIMESTAMP, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_0eb2571961f9774ae1058b725cf" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_97c42323b4c9377fa78056441f" ON "plugin_storage" ("scope") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_40a393ddec1845ff18c7d9b814" ON "plugin_storage" ("expiresAt") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_2aff85897a46e0c3159a9d6e0c" ON "plugin_storage" ("scope", "key") `,
    );
    await queryRunner.query(
      `CREATE TABLE "plugin_registrations" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "plugin_id" character varying NOT NULL, "shared_config" jsonb NOT NULL DEFAULT '{}', "registered_at" TIMESTAMP NOT NULL DEFAULT now(), "organization_id" uuid, CONSTRAINT "PK_35f88083e3c953aa583e27e9a34" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_ff2132eb811444500e6358b303" ON "plugin_registrations" ("plugin_id", "organization_id") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."plugin_activations_scope_enum" AS ENUM('organization', 'calendar', 'user')`,
    );
    await queryRunner.query(
      `CREATE TABLE "plugin_activations" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "plugin_id" character varying NOT NULL, "scope" "public"."plugin_activations_scope_enum" NOT NULL, "scope_config" jsonb NOT NULL DEFAULT '{}', "shared_overrides" jsonb NOT NULL DEFAULT '{}', "enabled" boolean NOT NULL DEFAULT true, "activated_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "last_health_check_at" TIMESTAMP, "last_health_check_result" jsonb, "registration_id" uuid, "organization_id" uuid, "calendar_id" uuid, CONSTRAINT "PK_7ea9372284ccf10030252397f43" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_333bed55954ba5ead622215d77" ON "plugin_activations" ("plugin_id", "enabled") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_fa0f271305ace09531d267e424" ON "plugin_activations" ("organization_id", "enabled") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_94923fa51f07eab28a836ae8e5" ON "plugin_activations" ("plugin_id", "organization_id", "calendar_id") `,
    );
    await queryRunner.query(
      `ALTER TABLE "plugin_registrations" ADD CONSTRAINT "FK_9ab31c365675e4989b4c6254f4f" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "plugin_activations" ADD CONSTRAINT "FK_c3248f6ae093e048d86aea4eefc" FOREIGN KEY ("registration_id") REFERENCES "plugin_registrations"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "plugin_activations" ADD CONSTRAINT "FK_8e521335825a2c39faaceb34454" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "plugin_activations" ADD CONSTRAINT "FK_095ce41f820d5bd0280c3bf39e4" FOREIGN KEY ("calendar_id") REFERENCES "calendars"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop new plugin system tables and constraints
    await queryRunner.query(
      `ALTER TABLE "plugin_activations" DROP CONSTRAINT "FK_095ce41f820d5bd0280c3bf39e4"`,
    );
    await queryRunner.query(
      `ALTER TABLE "plugin_activations" DROP CONSTRAINT "FK_8e521335825a2c39faaceb34454"`,
    );
    await queryRunner.query(
      `ALTER TABLE "plugin_activations" DROP CONSTRAINT "FK_c3248f6ae093e048d86aea4eefc"`,
    );
    await queryRunner.query(
      `ALTER TABLE "plugin_registrations" DROP CONSTRAINT "FK_9ab31c365675e4989b4c6254f4f"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_94923fa51f07eab28a836ae8e5"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_fa0f271305ace09531d267e424"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_333bed55954ba5ead622215d77"`,
    );
    await queryRunner.query(`DROP TABLE "plugin_activations"`);
    await queryRunner.query(
      `DROP TYPE "public"."plugin_activations_scope_enum"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_ff2132eb811444500e6358b303"`,
    );
    await queryRunner.query(`DROP TABLE "plugin_registrations"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_2aff85897a46e0c3159a9d6e0c"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_40a393ddec1845ff18c7d9b814"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_97c42323b4c9377fa78056441f"`,
    );
    await queryRunner.query(`DROP TABLE "plugin_storage"`);

    // Recreate old plugin system tables
    await queryRunner.query(
      `CREATE TABLE "plugin_configurations" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "organization_id" uuid NOT NULL, "plugin_name" character varying NOT NULL, "plugin_version" character varying, "credentials" jsonb NOT NULL DEFAULT '{}', "settings" jsonb NOT NULL DEFAULT '{}', "metadata" jsonb DEFAULT '{}', "enabled" boolean NOT NULL DEFAULT true, "last_error" character varying, "last_error_at" TIMESTAMP, "retry_count" integer NOT NULL DEFAULT '0', "max_retries" integer NOT NULL DEFAULT '3', "health_status" character varying NOT NULL DEFAULT 'unknown', "created_by" uuid, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_972d024372f68116633b1240ef9" UNIQUE ("organization_id", "plugin_name"), CONSTRAINT "PK_15158ce3d0507a5e6cb497183da" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_5e2d392be1034e947096996501" ON "plugin_configurations" ("organization_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_eb2e0c447a4c210d937a97122f" ON "plugin_configurations" ("organization_id", "enabled")`,
    );
    await queryRunner.query(
      `CREATE TABLE "plugin_sync_logs" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "plugin_config_id" uuid NOT NULL, "organization_id" uuid NOT NULL, "appointment_id" uuid NOT NULL, "external_id" character varying, "operation_type" character varying NOT NULL, "sync_status" character varying NOT NULL, "message" text, "errors" jsonb, "warnings" jsonb, "metadata" jsonb, "response_time_ms" integer, "retry_attempt" integer NOT NULL DEFAULT '0', "retry_after" TIMESTAMP, "created_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_e61a9db164dd19dbdb1e918de10" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_6bfe36c08bee11619e45b9745d" ON "plugin_sync_logs" ("organization_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_a7bbe4d1228cbe70390dc00e14" ON "plugin_sync_logs" ("appointment_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_0e79b1cf064fc8e545fc512577" ON "plugin_sync_logs" ("organization_id", "created_at")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_86d5db6ef4cfa2aca8fc186b69" ON "plugin_sync_logs" ("plugin_config_id", "created_at")`,
    );
    await queryRunner.query(
      `CREATE TABLE "calendar_plugin_configurations" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "calendar_id" uuid NOT NULL, "organization_id" character varying NOT NULL, "plugin_name" character varying NOT NULL, "plugin_version" character varying, "credentials" jsonb NOT NULL DEFAULT '{}', "settings" jsonb NOT NULL DEFAULT '{}', "metadata" jsonb DEFAULT '{}', "enabled" boolean NOT NULL DEFAULT true, "last_error" character varying, "last_error_at" TIMESTAMP, "retry_count" integer NOT NULL DEFAULT '0', "max_retries" integer NOT NULL DEFAULT '3', "health_status" character varying NOT NULL DEFAULT 'unknown', "created_by" character varying, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_4c709cf7dc2ed8b44c605261b6c" UNIQUE ("calendar_id", "plugin_name"), CONSTRAINT "PK_eccd05ff478c247a60227abf33a" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_57e47fb209698961db1e1cdbb7" ON "calendar_plugin_configurations" ("calendar_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_af798b1c8dfdaea7dfd164efc3" ON "calendar_plugin_configurations" ("organization_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_ce7b01811f64876b64e67fac1d" ON "calendar_plugin_configurations" ("calendar_id", "enabled")`,
    );

    // Recreate foreign key constraints for old tables
    await queryRunner.query(
      `ALTER TABLE "plugin_configurations" ADD CONSTRAINT "FK_5e2d392be1034e9470969965018" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "plugin_configurations" ADD CONSTRAINT "FK_285182b5cd98b38074b88002aa1" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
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
    await queryRunner.query(
      `ALTER TABLE "calendar_plugin_configurations" ADD CONSTRAINT "FK_57e47fb209698961db1e1cdbb7c" FOREIGN KEY ("calendar_id") REFERENCES "calendars"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }
}
