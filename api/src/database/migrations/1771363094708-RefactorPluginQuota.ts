import { MigrationInterface, QueryRunner } from 'typeorm';

export class RefactorPluginQuota1771363094708 implements MigrationInterface {
  name = 'RefactorPluginQuota1771363094708';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "organization_quota_plugins" RENAME COLUMN "isEnabled" TO "isProvisioned"`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "organization_quota_plugins" RENAME COLUMN "isProvisioned" TO "isEnabled"`,
    );
  }
}
