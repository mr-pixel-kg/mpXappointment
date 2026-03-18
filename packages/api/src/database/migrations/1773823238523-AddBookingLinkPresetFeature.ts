import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddBookingLinkPresetFeature1773823238523 implements MigrationInterface {
  name = 'AddBookingLinkPresetFeature1773823238523';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "booking_link_presets" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "token" character varying(16) NOT NULL, "label" character varying(200) NOT NULL, "description" character varying(500), "payload" jsonb NOT NULL, "expiresAt" TIMESTAMP WITH TIME ZONE, "maxUses" integer, "useCount" integer NOT NULL DEFAULT '0', "isRevoked" boolean NOT NULL DEFAULT false, "revokedAt" TIMESTAMP WITH TIME ZONE, "lastUsedAt" TIMESTAMP WITH TIME ZONE, "metadata" jsonb, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "deletedAt" TIMESTAMP WITH TIME ZONE, "calendarFormId" uuid, "createdById" uuid, CONSTRAINT "UQ_672805f4992cab48df4fe3c3e2a" UNIQUE ("token"), CONSTRAINT "PK_dd50ef05ef1a33520f86ee2b767" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "booking_link_presets" ADD CONSTRAINT "FK_1b40e235f0341f62b651660c571" FOREIGN KEY ("calendarFormId") REFERENCES "calendar_forms"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "booking_link_presets" ADD CONSTRAINT "FK_e10f741910595744e0cbeb2730c" FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "booking_link_presets" DROP CONSTRAINT "FK_e10f741910595744e0cbeb2730c"`,
    );
    await queryRunner.query(
      `ALTER TABLE "booking_link_presets" DROP CONSTRAINT "FK_1b40e235f0341f62b651660c571"`,
    );
    await queryRunner.query(`DROP TABLE "booking_link_presets"`);
  }
}
