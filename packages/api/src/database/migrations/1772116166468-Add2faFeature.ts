import { MigrationInterface, QueryRunner } from 'typeorm';

export class Add2faFeature1772116166468 implements MigrationInterface {
  name = 'Add2faFeature1772116166468';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "public"."two_factor_configs_method_enum" AS ENUM('totp', 'email')`,
    );
    await queryRunner.query(
      `CREATE TABLE "two_factor_configs" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "method" "public"."two_factor_configs_method_enum" NOT NULL, "totpEncryptedSecret" character varying(255), "totpSecretIv" character varying(24), "totpSecretTag" character varying(32), "enabledAt" TIMESTAMP WITH TIME ZONE NOT NULL, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "userId" uuid, CONSTRAINT "PK_782b9274c0f0970112e91b592f7" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_4b75c8aaa11ed1786461bcd9e7" ON "two_factor_configs" ("userId") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."two_factor_challenges_method_enum" AS ENUM('totp', 'email')`,
    );
    await queryRunner.query(
      `CREATE TABLE "two_factor_challenges" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "token" character varying(64) NOT NULL, "method" "public"."two_factor_challenges_method_enum" NOT NULL, "emailOtpHash" character varying(60), "emailOtpExpiresAt" TIMESTAMP WITH TIME ZONE, "failedAttempts" integer NOT NULL DEFAULT '0', "rememberDevice" boolean NOT NULL DEFAULT false, "metadata" jsonb, "expiresAt" TIMESTAMP WITH TIME ZONE NOT NULL, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "userId" uuid, CONSTRAINT "PK_53589ae9a471fd0b5e8a0d18a74" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_5af2f69216672d4947280d0462" ON "two_factor_challenges" ("userId") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_59447f3d0789827abe652659c5" ON "two_factor_challenges" ("token") `,
    );
    await queryRunner.query(
      `CREATE TABLE "two_factor_backup_codes" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "codeHash" character varying(60) NOT NULL, "usedAt" TIMESTAMP WITH TIME ZONE, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "twoFactorConfigId" uuid, CONSTRAINT "PK_09d12fab70006efaa94f54e6871" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "users" ADD "twoFactorEnabled" boolean NOT NULL DEFAULT false`,
    );
    await queryRunner.query(
      `ALTER TABLE "two_factor_configs" ADD CONSTRAINT "FK_4b75c8aaa11ed1786461bcd9e78" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "two_factor_challenges" ADD CONSTRAINT "FK_5af2f69216672d4947280d04621" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "two_factor_backup_codes" ADD CONSTRAINT "FK_6ffae8bd87372c14cbaff6de17e" FOREIGN KEY ("twoFactorConfigId") REFERENCES "two_factor_configs"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "two_factor_backup_codes" DROP CONSTRAINT "FK_6ffae8bd87372c14cbaff6de17e"`,
    );
    await queryRunner.query(
      `ALTER TABLE "two_factor_challenges" DROP CONSTRAINT "FK_5af2f69216672d4947280d04621"`,
    );
    await queryRunner.query(
      `ALTER TABLE "two_factor_configs" DROP CONSTRAINT "FK_4b75c8aaa11ed1786461bcd9e78"`,
    );
    await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "twoFactorEnabled"`);
    await queryRunner.query(`DROP TABLE "two_factor_backup_codes"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_59447f3d0789827abe652659c5"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_5af2f69216672d4947280d0462"`);
    await queryRunner.query(`DROP TABLE "two_factor_challenges"`);
    await queryRunner.query(`DROP TYPE "public"."two_factor_challenges_method_enum"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_4b75c8aaa11ed1786461bcd9e7"`);
    await queryRunner.query(`DROP TABLE "two_factor_configs"`);
    await queryRunner.query(`DROP TYPE "public"."two_factor_configs_method_enum"`);
  }
}
