import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddPluginDataStorage1771235300407 implements MigrationInterface {
  name = 'AddPluginDataStorage1771235300407';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "public"."plugin_data_pluginid_enum" AS ENUM('microsoft-calendar')`,
    );
    await queryRunner.query(
      `CREATE TABLE "plugin_data" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "pluginId" "public"."plugin_data_pluginid_enum" NOT NULL, "key" character varying(128) NOT NULL, "value" jsonb NOT NULL, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "appointmentId" uuid, CONSTRAINT "PK_93d4a3b44008a1b44dd7c7060f6" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_e3504f76989e48f2a71356eced" ON "plugin_data" ("pluginId", "key") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_e9c31f5de2fe6d583f235a2ffb" ON "plugin_data" ("pluginId", "appointmentId", "key") `,
    );
    await queryRunner.query(
      `ALTER TABLE "plugin_data" ADD CONSTRAINT "FK_835ea91dc5d44ab63b5a7d366e0" FOREIGN KEY ("appointmentId") REFERENCES "appointments"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "plugin_data" DROP CONSTRAINT "FK_835ea91dc5d44ab63b5a7d366e0"`,
    );
    await queryRunner.query(`DROP INDEX "public"."IDX_e9c31f5de2fe6d583f235a2ffb"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_e3504f76989e48f2a71356eced"`);
    await queryRunner.query(`DROP TABLE "plugin_data"`);
    await queryRunner.query(`DROP TYPE "public"."plugin_data_pluginid_enum"`);
  }
}
