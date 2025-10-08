import { MigrationInterface, QueryRunner } from "typeorm";

export class Test1759911809611 implements MigrationInterface {
    name = 'Test1759911809611'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX "public"."IDX_0ea00dd1da0048ae6f62e8ea56"`);
        await queryRunner.query(`ALTER TABLE "appointments" DROP COLUMN "end"`);
        await queryRunner.query(`ALTER TABLE "appointments" ADD "end" character varying NOT NULL`);
        await queryRunner.query(`CREATE INDEX "IDX_0ea00dd1da0048ae6f62e8ea56" ON "appointments" ("start", "end") `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX "public"."IDX_0ea00dd1da0048ae6f62e8ea56"`);
        await queryRunner.query(`ALTER TABLE "appointments" DROP COLUMN "end"`);
        await queryRunner.query(`ALTER TABLE "appointments" ADD "end" TIMESTAMP NOT NULL`);
        await queryRunner.query(`CREATE INDEX "IDX_0ea00dd1da0048ae6f62e8ea56" ON "appointments" ("start", "end") `);
    }

}
