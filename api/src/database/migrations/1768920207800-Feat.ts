import { MigrationInterface, QueryRunner } from 'typeorm';

export class Feat1768920207800 implements MigrationInterface {
  name = 'Feat1768920207800';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "public"."organization_plugin_configs_pluginid_enum" AS ENUM('microsoft-calendar')`,
    );
    await queryRunner.query(
      `CREATE TABLE "organization_plugin_configs" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "pluginId" "public"."organization_plugin_configs_pluginid_enum" NOT NULL, "isEnabled" boolean NOT NULL DEFAULT false, "config" jsonb NOT NULL DEFAULT '{}', "internalData" jsonb NOT NULL DEFAULT '{}', "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "organizationId" uuid, CONSTRAINT "PK_27681cf50f804860e8f995b44ee" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_24a28aba9c4f003b08d686f0b0" ON "organization_plugin_configs" ("organizationId", "pluginId") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."organization_quota_plugins_pluginid_enum" AS ENUM('microsoft-calendar')`,
    );
    await queryRunner.query(
      `CREATE TABLE "organization_quota_plugins" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "pluginId" "public"."organization_quota_plugins_pluginid_enum" NOT NULL, "isEnabled" boolean NOT NULL DEFAULT true, "provisionedAt" TIMESTAMP WITH TIME ZONE, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "organization_quota_id" uuid, CONSTRAINT "PK_0a37cddccecc287ce4494d19dec" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_e6180e8c8ff195474b1506d6a7" ON "organization_quota_plugins" ("organization_quota_id", "pluginId") `,
    );
    await queryRunner.query(
      `CREATE TABLE "organization_quotas" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "maxUsers" integer NOT NULL DEFAULT '10', "maxCalendars" integer NOT NULL DEFAULT '5', "isActive" boolean NOT NULL DEFAULT true, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "organization_id" uuid, CONSTRAINT "REL_d56d680b1ced473390aff0b5cd" UNIQUE ("organization_id"), CONSTRAINT "PK_f376a0fec66d7bfa82448739adf" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_d56d680b1ced473390aff0b5cd" ON "organization_quotas" ("organization_id") `,
    );
    await queryRunner.query(
      `CREATE TABLE "availability_overrides" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "start_at" TIMESTAMP NOT NULL, "end_at" TIMESTAMP NOT NULL, "is_available" boolean NOT NULL DEFAULT false, "title" character varying(255), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "calendar_id" uuid, CONSTRAINT "CHK_eaf4891952f75cd3292732d089" CHECK (end_at > start_at), CONSTRAINT "PK_6538072d7a05f95e5c1444a10ba" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_0406c467feb9dad728209ffa11" ON "availability_overrides" ("calendar_id", "start_at", "end_at") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."availability_schedules_day_of_week_enum" AS ENUM('sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday')`,
    );
    await queryRunner.query(
      `CREATE TABLE "availability_schedules" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "day_of_week" "public"."availability_schedules_day_of_week_enum" NOT NULL, "start_time" TIME NOT NULL, "end_time" TIME NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "calendar_id" uuid, CONSTRAINT "CHK_e5e2ea8b8c1c2cf659ad14fe71" CHECK (end_time > start_time), CONSTRAINT "PK_cfb5fcd683ea4ea6bec3183a216" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_2929acf6dbafa3d9bb90e6372d" ON "availability_schedules" ("calendar_id", "day_of_week") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."calendar_plugin_configs_pluginid_enum" AS ENUM('microsoft-calendar')`,
    );
    await queryRunner.query(
      `CREATE TABLE "calendar_plugin_configs" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "pluginId" "public"."calendar_plugin_configs_pluginid_enum" NOT NULL, "isEnabled" boolean NOT NULL DEFAULT true, "config" jsonb NOT NULL DEFAULT '{}', "internalData" jsonb NOT NULL DEFAULT '{}', "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "calendarId" uuid, "organizationPluginConfigId" uuid, CONSTRAINT "PK_3426681e98f31e8e42573fb3139" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_d68c21cb3263d596ee08ab6b8c" ON "calendar_plugin_configs" ("calendarId", "pluginId") `,
    );
    await queryRunner.query(
      `ALTER TABLE "calendars" ADD "timezone" character varying(100) NOT NULL DEFAULT 'UTC'`,
    );
    await queryRunner.query(
      `ALTER TABLE "organization_plugin_configs" ADD CONSTRAINT "FK_5a528cd003a34f24d6afa3b4fb3" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "organization_quota_plugins" ADD CONSTRAINT "FK_a2a2800c498dbc596cf63337a43" FOREIGN KEY ("organization_quota_id") REFERENCES "organization_quotas"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "organization_quotas" ADD CONSTRAINT "FK_d56d680b1ced473390aff0b5cd9" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "availability_overrides" ADD CONSTRAINT "FK_e2baf00b1549d11fece37d7de76" FOREIGN KEY ("calendar_id") REFERENCES "calendars"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "availability_schedules" ADD CONSTRAINT "FK_c8e2f8635a878d6ed56f5790822" FOREIGN KEY ("calendar_id") REFERENCES "calendars"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "calendar_plugin_configs" ADD CONSTRAINT "FK_c3e19396824f25d0c568cecf985" FOREIGN KEY ("calendarId") REFERENCES "calendars"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "calendar_plugin_configs" ADD CONSTRAINT "FK_97878bee1b81885a7ef42896c25" FOREIGN KEY ("organizationPluginConfigId") REFERENCES "organization_plugin_configs"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "calendar_plugin_configs" DROP CONSTRAINT "FK_97878bee1b81885a7ef42896c25"`,
    );
    await queryRunner.query(
      `ALTER TABLE "calendar_plugin_configs" DROP CONSTRAINT "FK_c3e19396824f25d0c568cecf985"`,
    );
    await queryRunner.query(
      `ALTER TABLE "availability_schedules" DROP CONSTRAINT "FK_c8e2f8635a878d6ed56f5790822"`,
    );
    await queryRunner.query(
      `ALTER TABLE "availability_overrides" DROP CONSTRAINT "FK_e2baf00b1549d11fece37d7de76"`,
    );
    await queryRunner.query(
      `ALTER TABLE "organization_quotas" DROP CONSTRAINT "FK_d56d680b1ced473390aff0b5cd9"`,
    );
    await queryRunner.query(
      `ALTER TABLE "organization_quota_plugins" DROP CONSTRAINT "FK_a2a2800c498dbc596cf63337a43"`,
    );
    await queryRunner.query(
      `ALTER TABLE "organization_plugin_configs" DROP CONSTRAINT "FK_5a528cd003a34f24d6afa3b4fb3"`,
    );
    await queryRunner.query(`ALTER TABLE "calendars" DROP COLUMN "timezone"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_d68c21cb3263d596ee08ab6b8c"`);
    await queryRunner.query(`DROP TABLE "calendar_plugin_configs"`);
    await queryRunner.query(`DROP TYPE "public"."calendar_plugin_configs_pluginid_enum"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_2929acf6dbafa3d9bb90e6372d"`);
    await queryRunner.query(`DROP TABLE "availability_schedules"`);
    await queryRunner.query(`DROP TYPE "public"."availability_schedules_day_of_week_enum"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_0406c467feb9dad728209ffa11"`);
    await queryRunner.query(`DROP TABLE "availability_overrides"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_d56d680b1ced473390aff0b5cd"`);
    await queryRunner.query(`DROP TABLE "organization_quotas"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_e6180e8c8ff195474b1506d6a7"`);
    await queryRunner.query(`DROP TABLE "organization_quota_plugins"`);
    await queryRunner.query(`DROP TYPE "public"."organization_quota_plugins_pluginid_enum"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_24a28aba9c4f003b08d686f0b0"`);
    await queryRunner.query(`DROP TABLE "organization_plugin_configs"`);
    await queryRunner.query(`DROP TYPE "public"."organization_plugin_configs_pluginid_enum"`);
  }
}
