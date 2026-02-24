import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddFormColor1771314260485 implements MigrationInterface {
  name = 'AddFormColor1771314260485';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "forms" ADD "color" character varying(7)`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "forms" DROP COLUMN "color"`);
  }
}
