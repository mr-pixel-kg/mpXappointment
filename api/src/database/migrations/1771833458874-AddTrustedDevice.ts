import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddTrustedDevice1771833458874 implements MigrationInterface {
  name = 'AddTrustedDevice1771833458874';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "trusted_devices" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "tokenHash" character varying(64) NOT NULL, "device" character varying(100), "browser" character varying(100), "os" character varying(100), "ipAddress" character varying(45), "lastUsedAt" TIMESTAMP WITH TIME ZONE NOT NULL, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "userId" uuid, CONSTRAINT "PK_bc545fd72c357ff2edc8bbc7deb" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_c562dca1e8775d442fdbd4e38e" ON "trusted_devices" ("userId", "tokenHash") `,
    );
    await queryRunner.query(
      `ALTER TABLE "trusted_devices" ADD CONSTRAINT "FK_d1623ce96eb58dbfc177e00e413" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "trusted_devices" DROP CONSTRAINT "FK_d1623ce96eb58dbfc177e00e413"`,
    );
    await queryRunner.query(`DROP INDEX "public"."IDX_c562dca1e8775d442fdbd4e38e"`);
    await queryRunner.query(`DROP TABLE "trusted_devices"`);
  }
}
