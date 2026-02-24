import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddMoreFormSettings1771928461016 implements MigrationInterface {
  name = 'AddMoreFormSettings1771928461016';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "forms" ADD "browserTitle" character varying(500)`);
    await queryRunner.query(`ALTER TABLE "forms" ADD "stepper" boolean NOT NULL DEFAULT true`);
    await queryRunner.query(`ALTER TABLE "forms" ADD "favicon_id" uuid`);
    await queryRunner.query(
      `ALTER TABLE "forms" ADD CONSTRAINT "UQ_cef0e4e51b820645462ab7f674a" UNIQUE ("favicon_id")`,
    );
    await queryRunner.query(
      `ALTER TABLE "forms" ADD CONSTRAINT "FK_cef0e4e51b820645462ab7f674a" FOREIGN KEY ("favicon_id") REFERENCES "media"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "forms" DROP CONSTRAINT "FK_cef0e4e51b820645462ab7f674a"`);
    await queryRunner.query(`ALTER TABLE "forms" DROP CONSTRAINT "UQ_cef0e4e51b820645462ab7f674a"`);
    await queryRunner.query(`ALTER TABLE "forms" DROP COLUMN "favicon_id"`);
    await queryRunner.query(`ALTER TABLE "forms" DROP COLUMN "stepper"`);
    await queryRunner.query(`ALTER TABLE "forms" DROP COLUMN "browserTitle"`);
  }
}
