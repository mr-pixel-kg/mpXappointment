import { MigrationInterface, QueryRunner } from 'typeorm';

export class PluginSystemV21760017142658 implements MigrationInterface {
  name = 'PluginSystemV21760017142658';

  public async up(queryRunner: QueryRunner): Promise<void> {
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
  }
}
