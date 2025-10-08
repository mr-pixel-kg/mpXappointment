import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddContributorRoleSpectator1759914749180
  implements MigrationInterface
{
  name = 'AddContributorRoleSpectator1759914749180';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TYPE "public"."contributors_role_enum" RENAME TO "contributors_role_enum_old"`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."contributors_role_enum" AS ENUM('creator', 'manager', 'contributor', 'spectator')`,
    );
    await queryRunner.query(
      `ALTER TABLE "contributors" ALTER COLUMN "role" TYPE "public"."contributors_role_enum" USING "role"::"text"::"public"."contributors_role_enum"`,
    );
    await queryRunner.query(`DROP TYPE "public"."contributors_role_enum_old"`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "public"."contributors_role_enum_old" AS ENUM('creator', 'manager', 'contributor')`,
    );
    await queryRunner.query(
      `ALTER TABLE "contributors" ALTER COLUMN "role" TYPE "public"."contributors_role_enum_old" USING "role"::"text"::"public"."contributors_role_enum_old"`,
    );
    await queryRunner.query(`DROP TYPE "public"."contributors_role_enum"`);
    await queryRunner.query(
      `ALTER TYPE "public"."contributors_role_enum_old" RENAME TO "contributors_role_enum"`,
    );
  }
}
