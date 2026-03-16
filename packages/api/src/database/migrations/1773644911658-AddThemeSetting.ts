import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddThemeSetting1773644911658 implements MigrationInterface {
  name = 'AddThemeSetting1773644911658';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "public"."users_theme_enum" AS ENUM('light', 'dark', 'system')`,
    );
    await queryRunner.query(
      `ALTER TABLE "users" ADD "theme" "public"."users_theme_enum" NOT NULL DEFAULT 'system'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "theme"`);
    await queryRunner.query(`DROP TYPE "public"."users_theme_enum"`);
  }
}
