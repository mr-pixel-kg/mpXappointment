import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddImpersonation1796804117225 implements MigrationInterface {
  name = 'AddImpersonation1796804117225';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "sessions" ADD "impersonatorSessionId" uuid`);
    await queryRunner.query(`ALTER TABLE "audit_logs" ADD "impersonatorId" uuid`);
    await queryRunner.query(
      `CREATE INDEX "IDX_0a866411fe420d76d91cd0da10" ON "sessions" ("impersonatorSessionId") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_8f92ae56da4cbff3820a3b5cac" ON "audit_logs" ("impersonatorId") `,
    );
    await queryRunner.query(
      `ALTER TABLE "sessions" ADD CONSTRAINT "FK_0a866411fe420d76d91cd0da10e" FOREIGN KEY ("impersonatorSessionId") REFERENCES "sessions"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "audit_logs" ADD CONSTRAINT "FK_8f92ae56da4cbff3820a3b5cac0" FOREIGN KEY ("impersonatorId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "audit_logs" DROP CONSTRAINT "FK_8f92ae56da4cbff3820a3b5cac0"`,
    );
    await queryRunner.query(
      `ALTER TABLE "sessions" DROP CONSTRAINT "FK_0a866411fe420d76d91cd0da10e"`,
    );
    await queryRunner.query(`DROP INDEX "public"."IDX_8f92ae56da4cbff3820a3b5cac"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_0a866411fe420d76d91cd0da10"`);
    await queryRunner.query(`ALTER TABLE "audit_logs" DROP COLUMN "impersonatorId"`);
    await queryRunner.query(`ALTER TABLE "sessions" DROP COLUMN "impersonatorSessionId"`);
  }
}
