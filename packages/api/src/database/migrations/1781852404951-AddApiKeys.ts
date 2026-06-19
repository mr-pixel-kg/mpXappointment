import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddApiKeys1781852404951 implements MigrationInterface {
  name = 'AddApiKeys1781852404951';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "api_keys" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "name" character varying(100) NOT NULL, "lookupId" character varying(16) NOT NULL, "secretHash" character varying(64) NOT NULL, "last4" character varying(4) NOT NULL, "scopes" jsonb NOT NULL, "expiresAt" TIMESTAMP WITH TIME ZONE, "lastUsedAt" TIMESTAMP WITH TIME ZONE, "revokedAt" TIMESTAMP WITH TIME ZONE, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "deletedAt" TIMESTAMP WITH TIME ZONE, "organizationId" uuid, "createdById" uuid, CONSTRAINT "PK_5c8a79801b44bd27b79228e1dad" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_7192b86ac75140333b34c91535" ON "api_keys" ("lookupId") `,
    );
    await queryRunner.query(
      `ALTER TABLE "organization_quotas" ADD "apiKeysEnabled" boolean NOT NULL DEFAULT false`,
    );
    await queryRunner.query(
      `ALTER TABLE "api_keys" ADD CONSTRAINT "FK_1888b4544f52d274e98f6f1aa62" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "api_keys" ADD CONSTRAINT "FK_bdf7b6da2e124011d405f5ce831" FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "api_keys" DROP CONSTRAINT "FK_bdf7b6da2e124011d405f5ce831"`,
    );
    await queryRunner.query(
      `ALTER TABLE "api_keys" DROP CONSTRAINT "FK_1888b4544f52d274e98f6f1aa62"`,
    );
    await queryRunner.query(`ALTER TABLE "organization_quotas" DROP COLUMN "apiKeysEnabled"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_7192b86ac75140333b34c91535"`);
    await queryRunner.query(`DROP TABLE "api_keys"`);
  }
}
