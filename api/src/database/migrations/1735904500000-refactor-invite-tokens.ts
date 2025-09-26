import { MigrationInterface, QueryRunner } from 'typeorm';

export class RefactorInviteTokens1735904500000 implements MigrationInterface {
  name = 'RefactorInviteTokens1735904500000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "memberships" ADD "email" character varying`);

    await queryRunner.query(`ALTER TABLE "memberships" ALTER COLUMN "user_id" DROP NOT NULL`);

    await queryRunner.query(`
      CREATE UNIQUE INDEX "IDX_memberships_organization_email"
      ON "memberships" ("organization_id", "email")
      WHERE "email" IS NOT NULL
    `);

    await queryRunner.query(`DROP TABLE IF EXISTS "invite_tokens" CASCADE`);

    await queryRunner.query(`
      CREATE TABLE "invite_tokens" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "email" character varying NOT NULL,
        "token" character varying NOT NULL,
        "membership_id" uuid NOT NULL,
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "UQ_invite_tokens_token" UNIQUE ("token"),
        CONSTRAINT "REL_invite_tokens_membership" UNIQUE ("membership_id"),
        CONSTRAINT "PK_invite_tokens" PRIMARY KEY ("id")
      )
    `);

    await queryRunner.query(`
      ALTER TABLE "invite_tokens"
      ADD CONSTRAINT "FK_invite_tokens_membership"
      FOREIGN KEY ("membership_id")
      REFERENCES "memberships"("id")
      ON DELETE CASCADE ON UPDATE NO ACTION
    `);

    await queryRunner.query(`CREATE INDEX "IDX_invite_tokens_token" ON "invite_tokens" ("token")`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "IDX_invite_tokens_token"`);

    await queryRunner.query(`ALTER TABLE "invite_tokens" DROP CONSTRAINT "FK_invite_tokens_membership"`);

    await queryRunner.query(`DROP TABLE "invite_tokens"`);

    await queryRunner.query(`
      CREATE TABLE "invite_tokens" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "email" character varying NOT NULL,
        "token" character varying NOT NULL,
        "organization_id" uuid NOT NULL,
        "role" character varying NOT NULL DEFAULT 'member',
        "invited_by" uuid,
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
        "used_at" TIMESTAMP,
        CONSTRAINT "UQ_invite_tokens_token" UNIQUE ("token"),
        CONSTRAINT "PK_invite_tokens" PRIMARY KEY ("id")
      )
    `);

    await queryRunner.query(`DROP INDEX "IDX_memberships_organization_email"`);

    await queryRunner.query(`ALTER TABLE "memberships" ALTER COLUMN "user_id" SET NOT NULL`);

    await queryRunner.query(`ALTER TABLE "memberships" DROP COLUMN "email"`);
  }
}