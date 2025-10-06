import { MigrationInterface, QueryRunner } from 'typeorm';

export class RemoveEmailFromMembership1759780655538
  implements MigrationInterface
{
  name = 'RemoveEmailFromMembership1759780655538';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "memberships" DROP CONSTRAINT "UQ_9813b0b021da720330ad22bb372"`,
    );
    await queryRunner.query(`ALTER TABLE "memberships" DROP COLUMN "email"`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "memberships" ADD "email" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "memberships" ADD CONSTRAINT "UQ_9813b0b021da720330ad22bb372" UNIQUE ("email", "organization_id")`,
    );
  }
}
