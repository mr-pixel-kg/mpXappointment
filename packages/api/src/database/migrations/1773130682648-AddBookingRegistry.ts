import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddBookingRegistry1773130682648 implements MigrationInterface {
  name = 'AddBookingRegistry1773130682648';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "public"."booking_instance_status_enum" AS ENUM('healthy', 'unhealthy', 'dead', 'deregistered')`,
    );
    await queryRunner.query(
      `CREATE TABLE "booking_instances" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "instanceId" uuid NOT NULL, "version" character varying(50) NOT NULL, "baseUrl" character varying(500) NOT NULL, "status" "public"."booking_instance_status_enum" NOT NULL DEFAULT 'healthy', "lastHeartbeat" TIMESTAMP WITH TIME ZONE NOT NULL, "registeredAt" TIMESTAMP WITH TIME ZONE NOT NULL, "metadata" jsonb, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "deletedAt" TIMESTAMP WITH TIME ZONE, "organizationId" uuid, CONSTRAINT "UQ_df060d9d78e355150223f44e586" UNIQUE ("instanceId"), CONSTRAINT "PK_ed56fe0a8cd3ff17dbf20266700" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_61d6fa44b2e086e61876959283" ON "booking_instances" ("status") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_df060d9d78e355150223f44e58" ON "booking_instances" ("instanceId") `,
    );
    await queryRunner.query(
      `ALTER TABLE "booking_instances" ADD CONSTRAINT "FK_bfc66b49eb7a815974abc572c21" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "booking_instances" DROP CONSTRAINT "FK_bfc66b49eb7a815974abc572c21"`,
    );
    await queryRunner.query(`DROP INDEX "public"."IDX_df060d9d78e355150223f44e58"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_61d6fa44b2e086e61876959283"`);
    await queryRunner.query(`DROP TABLE "booking_instances"`);
    await queryRunner.query(`DROP TYPE "public"."booking_instance_status_enum"`);
  }
}
