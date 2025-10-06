import { MigrationInterface, QueryRunner } from 'typeorm';

export class DescriptionAndCancelToken1759762691110
  implements MigrationInterface
{
  name = 'DescriptionAndCancelToken1759762691110';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX "public"."IDX_51d3f01aa7e7b3f1f4d5454a60"`,
    );
    await queryRunner.query(`ALTER TABLE "forms" DROP COLUMN "is_published"`);
    await queryRunner.query(
      `ALTER TABLE "appointments" ADD "cancellation_token" character varying`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "appointments" DROP COLUMN "cancellation_token"`,
    );
    await queryRunner.query(
      `ALTER TABLE "forms" ADD "is_published" boolean NOT NULL DEFAULT false`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_51d3f01aa7e7b3f1f4d5454a60" ON "forms" ("is_published") `,
    );
  }
}
