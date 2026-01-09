import { MigrationInterface, QueryRunner } from 'typeorm';

export class Init1767964090414 implements MigrationInterface {
  name = 'Init1767964090414';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "media" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "bucket" character varying(100) NOT NULL, "key" character varying(500) NOT NULL, "originalName" character varying(255) NOT NULL, "mimeType" character varying(127) NOT NULL, "size" bigint NOT NULL, "etag" character varying(64), "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "deletedAt" TIMESTAMP WITH TIME ZONE, CONSTRAINT "PK_f4e0fcac36e050de337b670d8bd" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_c58bf8951c9a6ba9277eebcbf5" ON "media" ("createdAt") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_9354d2330f75fd47e8e7cfacec" ON "media" ("mimeType") `,
    );
    await queryRunner.query(`CREATE INDEX "IDX_c0cfcdafa2eb41d23322141448" ON "media" ("bucket") `);
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_73249254969d2292e9bbd08db4" ON "media" ("bucket", "key") `,
    );
    await queryRunner.query(`CREATE TYPE "public"."users_role_enum" AS ENUM('admin', 'user')`);
    await queryRunner.query(
      `CREATE TABLE "users" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "username" character varying(50) NOT NULL, "email" character varying(255) NOT NULL, "password" character varying(255) NOT NULL, "firstName" character varying(100), "lastName" character varying(100), "role" "public"."users_role_enum" NOT NULL DEFAULT 'user', "emailVerifiedAt" TIMESTAMP WITH TIME ZONE, "emailVerificationToken" character varying(64), "emailVerificationTokenExpiresAt" TIMESTAMP WITH TIME ZONE, "passwordResetToken" character varying(64), "passwordResetTokenExpiresAt" TIMESTAMP WITH TIME ZONE, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "deletedAt" TIMESTAMP WITH TIME ZONE, "avatar_id" uuid, CONSTRAINT "UQ_fe0bb3f6520ee0469504521e710" UNIQUE ("username"), CONSTRAINT "UQ_97672ac88f789774dd47f7c8be3" UNIQUE ("email"), CONSTRAINT "REL_c3401836efedec3bec459c8f81" UNIQUE ("avatar_id"), CONSTRAINT "PK_a3ffb1c0c8416b9fc6f907b7433" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_fe0bb3f6520ee0469504521e71" ON "users" ("username") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_97672ac88f789774dd47f7c8be" ON "users" ("email") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."actor_type_enum" AS ENUM('user', 'system', 'service')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."audit_status_enum" AS ENUM('success', 'failure')`,
    );
    await queryRunner.query(
      `CREATE TABLE "audit_logs" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "actorId" uuid, "actorType" "public"."actor_type_enum" NOT NULL, "eventType" character varying(100) NOT NULL, "resourceType" character varying(50) NOT NULL, "resourceId" character varying(255) NOT NULL, "resourceName" character varying(500), "changes" jsonb, "metadata" jsonb, "correlationId" uuid NOT NULL, "requestId" uuid, "ipAddress" inet, "userAgent" text, "status" "public"."audit_status_enum" NOT NULL DEFAULT 'success', "errorMessage" text, "durationMs" integer, "deletedAt" TIMESTAMP WITH TIME ZONE, CONSTRAINT "PK_1bb179d048bbc581caa3b013439" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_c69efb19bf127c97e6740ad530" ON "audit_logs" ("createdAt") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_dded90d01882da143ef72396cd" ON "audit_logs" ("eventType") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_25eac74c764366df85314a08e6" ON "audit_logs" ("correlationId") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_8e229d453b21312155c6ab8cfd" ON "audit_logs" ("resourceType", "resourceId") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_678217ebecd415a0db47435d15" ON "audit_logs" ("actorId", "createdAt") `,
    );
    await queryRunner.query(
      `CREATE TABLE "sessions" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "userId" uuid NOT NULL, "hash" character varying(64) NOT NULL, "isValid" boolean NOT NULL DEFAULT true, "expiresAt" TIMESTAMP WITH TIME ZONE NOT NULL, "ipAddress" character varying(45), "userAgent" text, "device" character varying(100), "browser" character varying(100), "os" character varying(100), "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_3238ef96f18b355b671619111bc" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_31be0a69981767c841026c309e" ON "sessions" ("hash") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_8b77dd9b97421563f7cdccfea1" ON "sessions" ("userId", "isValid") `,
    );
    await queryRunner.query(
      `ALTER TABLE "users" ADD CONSTRAINT "FK_c3401836efedec3bec459c8f818" FOREIGN KEY ("avatar_id") REFERENCES "media"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "audit_logs" ADD CONSTRAINT "FK_2dc33f7f3c22e2e7badafca1d12" FOREIGN KEY ("actorId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "sessions" ADD CONSTRAINT "FK_57de40bc620f456c7311aa3a1e6" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "sessions" DROP CONSTRAINT "FK_57de40bc620f456c7311aa3a1e6"`,
    );
    await queryRunner.query(
      `ALTER TABLE "audit_logs" DROP CONSTRAINT "FK_2dc33f7f3c22e2e7badafca1d12"`,
    );
    await queryRunner.query(`ALTER TABLE "users" DROP CONSTRAINT "FK_c3401836efedec3bec459c8f818"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_8b77dd9b97421563f7cdccfea1"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_31be0a69981767c841026c309e"`);
    await queryRunner.query(`DROP TABLE "sessions"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_678217ebecd415a0db47435d15"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_8e229d453b21312155c6ab8cfd"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_25eac74c764366df85314a08e6"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_dded90d01882da143ef72396cd"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_c69efb19bf127c97e6740ad530"`);
    await queryRunner.query(`DROP TABLE "audit_logs"`);
    await queryRunner.query(`DROP TYPE "public"."audit_status_enum"`);
    await queryRunner.query(`DROP TYPE "public"."actor_type_enum"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_97672ac88f789774dd47f7c8be"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_fe0bb3f6520ee0469504521e71"`);
    await queryRunner.query(`DROP TABLE "users"`);
    await queryRunner.query(`DROP TYPE "public"."users_role_enum"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_73249254969d2292e9bbd08db4"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_c0cfcdafa2eb41d23322141448"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_9354d2330f75fd47e8e7cfacec"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_c58bf8951c9a6ba9277eebcbf5"`);
    await queryRunner.query(`DROP TABLE "media"`);
  }
}
