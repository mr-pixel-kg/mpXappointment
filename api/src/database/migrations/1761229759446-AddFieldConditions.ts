import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddFieldConditions1761229759446 implements MigrationInterface {
  name = 'AddFieldConditions1761229759446';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "form_fields" ADD "conditions" jsonb`);
    await queryRunner.query(`ALTER TABLE "form_steps" ADD "name" varchar(255)`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "form_steps" DROP COLUMN "name"`);
    await queryRunner.query(
      `ALTER TABLE "form_fields" DROP COLUMN "conditions"`,
    );
  }
}
