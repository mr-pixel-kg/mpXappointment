import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddGoogleCalendarPlugin1781246738613 implements MigrationInterface {
  name = 'AddGoogleCalendarPlugin1781246738613';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "public"."IDX_d68c21cb3263d596ee08ab6b8c"`);
    await queryRunner.query(
      `ALTER TYPE "public"."calendar_plugin_configs_pluginid_enum" RENAME TO "calendar_plugin_configs_pluginid_enum_old"`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."calendar_plugin_configs_pluginid_enum" AS ENUM('microsoft-calendar', 'discord', 'google-calendar')`,
    );
    await queryRunner.query(
      `ALTER TABLE "calendar_plugin_configs" ALTER COLUMN "pluginId" TYPE "public"."calendar_plugin_configs_pluginid_enum" USING "pluginId"::"text"::"public"."calendar_plugin_configs_pluginid_enum"`,
    );
    await queryRunner.query(`DROP TYPE "public"."calendar_plugin_configs_pluginid_enum_old"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_24a28aba9c4f003b08d686f0b0"`);
    await queryRunner.query(
      `ALTER TYPE "public"."organization_plugin_configs_pluginid_enum" RENAME TO "organization_plugin_configs_pluginid_enum_old"`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."organization_plugin_configs_pluginid_enum" AS ENUM('microsoft-calendar', 'discord', 'google-calendar')`,
    );
    await queryRunner.query(
      `ALTER TABLE "organization_plugin_configs" ALTER COLUMN "pluginId" TYPE "public"."organization_plugin_configs_pluginid_enum" USING "pluginId"::"text"::"public"."organization_plugin_configs_pluginid_enum"`,
    );
    await queryRunner.query(`DROP TYPE "public"."organization_plugin_configs_pluginid_enum_old"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_e6180e8c8ff195474b1506d6a7"`);
    await queryRunner.query(
      `ALTER TYPE "public"."organization_quota_plugins_pluginid_enum" RENAME TO "organization_quota_plugins_pluginid_enum_old"`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."organization_quota_plugins_pluginid_enum" AS ENUM('microsoft-calendar', 'discord', 'google-calendar')`,
    );
    await queryRunner.query(
      `ALTER TABLE "organization_quota_plugins" ALTER COLUMN "pluginId" TYPE "public"."organization_quota_plugins_pluginid_enum" USING "pluginId"::"text"::"public"."organization_quota_plugins_pluginid_enum"`,
    );
    await queryRunner.query(`DROP TYPE "public"."organization_quota_plugins_pluginid_enum_old"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_e3504f76989e48f2a71356eced"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_e9c31f5de2fe6d583f235a2ffb"`);
    await queryRunner.query(
      `ALTER TYPE "public"."plugin_data_pluginid_enum" RENAME TO "plugin_data_pluginid_enum_old"`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."plugin_data_pluginid_enum" AS ENUM('microsoft-calendar', 'discord', 'google-calendar')`,
    );
    await queryRunner.query(
      `ALTER TABLE "plugin_data" ALTER COLUMN "pluginId" TYPE "public"."plugin_data_pluginid_enum" USING "pluginId"::"text"::"public"."plugin_data_pluginid_enum"`,
    );
    await queryRunner.query(`DROP TYPE "public"."plugin_data_pluginid_enum_old"`);
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_d68c21cb3263d596ee08ab6b8c" ON "calendar_plugin_configs" ("calendarId", "pluginId") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_24a28aba9c4f003b08d686f0b0" ON "organization_plugin_configs" ("organizationId", "pluginId") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_e6180e8c8ff195474b1506d6a7" ON "organization_quota_plugins" ("organization_quota_id", "pluginId") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_e3504f76989e48f2a71356eced" ON "plugin_data" ("pluginId", "key") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_e9c31f5de2fe6d583f235a2ffb" ON "plugin_data" ("pluginId", "appointmentId", "key") `,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "public"."IDX_e9c31f5de2fe6d583f235a2ffb"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_e3504f76989e48f2a71356eced"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_e6180e8c8ff195474b1506d6a7"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_24a28aba9c4f003b08d686f0b0"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_d68c21cb3263d596ee08ab6b8c"`);
    await queryRunner.query(
      `CREATE TYPE "public"."plugin_data_pluginid_enum_old" AS ENUM('microsoft-calendar', 'discord')`,
    );
    await queryRunner.query(
      `ALTER TABLE "plugin_data" ALTER COLUMN "pluginId" TYPE "public"."plugin_data_pluginid_enum_old" USING "pluginId"::"text"::"public"."plugin_data_pluginid_enum_old"`,
    );
    await queryRunner.query(`DROP TYPE "public"."plugin_data_pluginid_enum"`);
    await queryRunner.query(
      `ALTER TYPE "public"."plugin_data_pluginid_enum_old" RENAME TO "plugin_data_pluginid_enum"`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_e9c31f5de2fe6d583f235a2ffb" ON "plugin_data" ("appointmentId", "key", "pluginId") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_e3504f76989e48f2a71356eced" ON "plugin_data" ("key", "pluginId") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."organization_quota_plugins_pluginid_enum_old" AS ENUM('microsoft-calendar', 'discord')`,
    );
    await queryRunner.query(
      `ALTER TABLE "organization_quota_plugins" ALTER COLUMN "pluginId" TYPE "public"."organization_quota_plugins_pluginid_enum_old" USING "pluginId"::"text"::"public"."organization_quota_plugins_pluginid_enum_old"`,
    );
    await queryRunner.query(`DROP TYPE "public"."organization_quota_plugins_pluginid_enum"`);
    await queryRunner.query(
      `ALTER TYPE "public"."organization_quota_plugins_pluginid_enum_old" RENAME TO "organization_quota_plugins_pluginid_enum"`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_e6180e8c8ff195474b1506d6a7" ON "organization_quota_plugins" ("organization_quota_id", "pluginId") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."organization_plugin_configs_pluginid_enum_old" AS ENUM('microsoft-calendar', 'discord')`,
    );
    await queryRunner.query(
      `ALTER TABLE "organization_plugin_configs" ALTER COLUMN "pluginId" TYPE "public"."organization_plugin_configs_pluginid_enum_old" USING "pluginId"::"text"::"public"."organization_plugin_configs_pluginid_enum_old"`,
    );
    await queryRunner.query(`DROP TYPE "public"."organization_plugin_configs_pluginid_enum"`);
    await queryRunner.query(
      `ALTER TYPE "public"."organization_plugin_configs_pluginid_enum_old" RENAME TO "organization_plugin_configs_pluginid_enum"`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_24a28aba9c4f003b08d686f0b0" ON "organization_plugin_configs" ("organizationId", "pluginId") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."calendar_plugin_configs_pluginid_enum_old" AS ENUM('microsoft-calendar', 'discord')`,
    );
    await queryRunner.query(
      `ALTER TABLE "calendar_plugin_configs" ALTER COLUMN "pluginId" TYPE "public"."calendar_plugin_configs_pluginid_enum_old" USING "pluginId"::"text"::"public"."calendar_plugin_configs_pluginid_enum_old"`,
    );
    await queryRunner.query(`DROP TYPE "public"."calendar_plugin_configs_pluginid_enum"`);
    await queryRunner.query(
      `ALTER TYPE "public"."calendar_plugin_configs_pluginid_enum_old" RENAME TO "calendar_plugin_configs_pluginid_enum"`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_d68c21cb3263d596ee08ab6b8c" ON "calendar_plugin_configs" ("calendarId", "pluginId") `,
    );
  }
}
