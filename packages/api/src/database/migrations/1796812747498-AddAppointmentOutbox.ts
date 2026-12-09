import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddAppointmentOutbox1796812747498 implements MigrationInterface {
  name = 'AddAppointmentOutbox1796812747498';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "appointment_outbox" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "appointmentId" uuid NOT NULL, "eventType" character varying(64) NOT NULL, "payload" jsonb NOT NULL, "status" character varying(16) NOT NULL DEFAULT 'pending', "completedHandlers" jsonb NOT NULL DEFAULT '[]', "attempts" integer NOT NULL DEFAULT '0', "lastError" text, "notifiedAt" TIMESTAMP WITH TIME ZONE, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "completedAt" TIMESTAMP WITH TIME ZONE, CONSTRAINT "PK_1fae289db5eb77c278e8aac1c49" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_092218cda5f54ba563d4d909b4" ON "appointment_outbox" ("appointmentId", "createdAt") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_7c66e930dd7b5f7be9db313e5f" ON "appointment_outbox" ("status", "createdAt") `,
    );
    await queryRunner.query(
      `ALTER TABLE "appointment_outbox" ADD CONSTRAINT "FK_f5d8fda77866dfbcbfb0e90c5d7" FOREIGN KEY ("appointmentId") REFERENCES "appointments"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "appointment_outbox" DROP CONSTRAINT "FK_f5d8fda77866dfbcbfb0e90c5d7"`,
    );
    await queryRunner.query(`DROP INDEX "public"."IDX_7c66e930dd7b5f7be9db313e5f"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_092218cda5f54ba563d4d909b4"`);
    await queryRunner.query(`DROP TABLE "appointment_outbox"`);
  }
}
