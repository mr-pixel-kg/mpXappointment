import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddDeploymentId1773232786620 implements MigrationInterface {
  name = 'AddDeploymentId1773232786620';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "booking_instances" ADD "deploymentId" uuid`);
    await queryRunner.query(`ALTER TABLE "appointments" ADD "bookingInstanceId" uuid`);
    await queryRunner.query(
      `ALTER TABLE "booking_instances" ALTER COLUMN "instanceVersion" SET DEFAULT '0.0.0'`,
    );
    await queryRunner.query(
      `ALTER TABLE "appointments" ADD CONSTRAINT "FK_3f5686b28f87ab75e879cc31ff8" FOREIGN KEY ("bookingInstanceId") REFERENCES "booking_instances"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "appointments" DROP CONSTRAINT "FK_3f5686b28f87ab75e879cc31ff8"`,
    );
    await queryRunner.query(
      `ALTER TABLE "booking_instances" ALTER COLUMN "instanceVersion" DROP DEFAULT`,
    );
    await queryRunner.query(`ALTER TABLE "appointments" DROP COLUMN "bookingInstanceId"`);
    await queryRunner.query(`ALTER TABLE "booking_instances" DROP COLUMN "deploymentId"`);
  }
}
