import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddInviteCode1768293831301 implements MigrationInterface {
  name = 'AddInviteCode1768293831301';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "public"."IDX_7dfa5b36a9305efc5b7e9f369a"`);
    await queryRunner.query(
      `ALTER TABLE "memberships" DROP CONSTRAINT "UQ_64893eb3c6fcaeaaee71a4d0ae1"`,
    );
    await queryRunner.query(
      `ALTER TABLE "organization_invitations" ADD "code" character varying(16) NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "organization_invitations" ADD "deletedAt" TIMESTAMP WITH TIME ZONE`,
    );
    await queryRunner.query(`ALTER TABLE "memberships" ADD "deletedAt" TIMESTAMP WITH TIME ZONE`);
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_5e8e4a594376cc959c615bf596" ON "organization_invitations" ("code") WHERE "deletedAt" IS NULL`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_72256a474f447710fc20505642" ON "organization_invitations" ("token") WHERE "deletedAt" IS NULL`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_a18660374aea00d370552d61c6" ON "memberships" ("userId", "organizationId") WHERE "deletedAt" IS NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "public"."IDX_a18660374aea00d370552d61c6"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_72256a474f447710fc20505642"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_5e8e4a594376cc959c615bf596"`);
    await queryRunner.query(`ALTER TABLE "memberships" DROP COLUMN "deletedAt"`);
    await queryRunner.query(`ALTER TABLE "organization_invitations" DROP COLUMN "deletedAt"`);
    await queryRunner.query(`ALTER TABLE "organization_invitations" DROP COLUMN "code"`);
    await queryRunner.query(
      `ALTER TABLE "memberships" ADD CONSTRAINT "UQ_64893eb3c6fcaeaaee71a4d0ae1" UNIQUE ("userId", "organizationId")`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_7dfa5b36a9305efc5b7e9f369a" ON "organization_invitations" ("token") `,
    );
  }
}
