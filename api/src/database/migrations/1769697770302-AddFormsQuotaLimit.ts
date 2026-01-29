import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddFormsQuotaLimit1769697770302 implements MigrationInterface {
  name = 'AddFormsQuotaLimit1769697770302';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "organization_quotas" ADD "maxForms" integer NOT NULL DEFAULT '5'`,
    );
    await queryRunner.query(
      `ALTER TABLE "sessions" DROP CONSTRAINT "FK_57de40bc620f456c7311aa3a1e6"`,
    );
    await queryRunner.query(`DROP INDEX "public"."IDX_8b77dd9b97421563f7cdccfea1"`);
    await queryRunner.query(`ALTER TABLE "sessions" ALTER COLUMN "userId" DROP NOT NULL`);
    await queryRunner.query(
      `ALTER TABLE "organization_invitations" DROP CONSTRAINT "FK_a36b0344f658384839d0ca39483"`,
    );
    await queryRunner.query(
      `ALTER TABLE "organization_invitations" DROP CONSTRAINT "FK_42551a8640e76595be597bd4f20"`,
    );
    await queryRunner.query(`DROP INDEX "public"."IDX_024da793a3a67d2f802e5bdc36"`);
    await queryRunner.query(
      `ALTER TABLE "organization_invitations" ALTER COLUMN "organizationId" DROP NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "organization_invitations" ALTER COLUMN "invitedById" DROP NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "memberships" DROP CONSTRAINT "FK_187d573e43b2c2aa3960df20b78"`,
    );
    await queryRunner.query(
      `ALTER TABLE "memberships" DROP CONSTRAINT "FK_98d23786d647f0ccf477b3b2867"`,
    );
    await queryRunner.query(`DROP INDEX "public"."IDX_a18660374aea00d370552d61c6"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_858ed5f8122cc5cb37e1feeff0"`);
    await queryRunner.query(`ALTER TABLE "memberships" ALTER COLUMN "userId" DROP NOT NULL`);
    await queryRunner.query(
      `ALTER TABLE "memberships" ALTER COLUMN "organizationId" DROP NOT NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_8b77dd9b97421563f7cdccfea1" ON "sessions" ("userId", "isValid") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_024da793a3a67d2f802e5bdc36" ON "organization_invitations" ("organizationId", "email") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_858ed5f8122cc5cb37e1feeff0" ON "memberships" ("organizationId", "role") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_a18660374aea00d370552d61c6" ON "memberships" ("userId", "organizationId") WHERE "deletedAt" IS NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "sessions" ADD CONSTRAINT "FK_57de40bc620f456c7311aa3a1e6" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "organization_invitations" ADD CONSTRAINT "FK_a36b0344f658384839d0ca39483" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "organization_invitations" ADD CONSTRAINT "FK_42551a8640e76595be597bd4f20" FOREIGN KEY ("invitedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "memberships" ADD CONSTRAINT "FK_187d573e43b2c2aa3960df20b78" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "memberships" ADD CONSTRAINT "FK_98d23786d647f0ccf477b3b2867" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "memberships" DROP CONSTRAINT "FK_98d23786d647f0ccf477b3b2867"`,
    );
    await queryRunner.query(
      `ALTER TABLE "memberships" DROP CONSTRAINT "FK_187d573e43b2c2aa3960df20b78"`,
    );
    await queryRunner.query(
      `ALTER TABLE "organization_invitations" DROP CONSTRAINT "FK_42551a8640e76595be597bd4f20"`,
    );
    await queryRunner.query(
      `ALTER TABLE "organization_invitations" DROP CONSTRAINT "FK_a36b0344f658384839d0ca39483"`,
    );
    await queryRunner.query(
      `ALTER TABLE "sessions" DROP CONSTRAINT "FK_57de40bc620f456c7311aa3a1e6"`,
    );
    await queryRunner.query(`DROP INDEX "public"."IDX_a18660374aea00d370552d61c6"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_858ed5f8122cc5cb37e1feeff0"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_024da793a3a67d2f802e5bdc36"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_8b77dd9b97421563f7cdccfea1"`);
    await queryRunner.query(`ALTER TABLE "memberships" ALTER COLUMN "organizationId" SET NOT NULL`);
    await queryRunner.query(`ALTER TABLE "memberships" ALTER COLUMN "userId" SET NOT NULL`);
    await queryRunner.query(
      `CREATE INDEX "IDX_858ed5f8122cc5cb37e1feeff0" ON "memberships" ("organizationId", "role") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_a18660374aea00d370552d61c6" ON "memberships" ("organizationId", "userId") WHERE ("deletedAt" IS NULL)`,
    );
    await queryRunner.query(
      `ALTER TABLE "memberships" ADD CONSTRAINT "FK_98d23786d647f0ccf477b3b2867" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "memberships" ADD CONSTRAINT "FK_187d573e43b2c2aa3960df20b78" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "organization_invitations" ALTER COLUMN "invitedById" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "organization_invitations" ALTER COLUMN "organizationId" SET NOT NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_024da793a3a67d2f802e5bdc36" ON "organization_invitations" ("email", "organizationId") `,
    );
    await queryRunner.query(
      `ALTER TABLE "organization_invitations" ADD CONSTRAINT "FK_42551a8640e76595be597bd4f20" FOREIGN KEY ("invitedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "organization_invitations" ADD CONSTRAINT "FK_a36b0344f658384839d0ca39483" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(`ALTER TABLE "sessions" ALTER COLUMN "userId" SET NOT NULL`);
    await queryRunner.query(
      `CREATE INDEX "IDX_8b77dd9b97421563f7cdccfea1" ON "sessions" ("isValid", "userId") `,
    );
    await queryRunner.query(
      `ALTER TABLE "sessions" ADD CONSTRAINT "FK_57de40bc620f456c7311aa3a1e6" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(`ALTER TABLE "organization_quotas" DROP COLUMN "maxForms"`);
  }
}
