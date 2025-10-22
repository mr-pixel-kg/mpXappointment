import { MigrationInterface, QueryRunner } from 'typeorm';

export class DatabaseNormalization1760939815081 implements MigrationInterface {
  name = 'DatabaseNormalization1760939815081';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "public"."plugin_health_checks_status_enum" AS ENUM('healthy', 'degraded', 'unhealthy', 'unknown')`,
    );
    await queryRunner.query(
      `CREATE TABLE "plugin_health_checks" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "status" "public"."plugin_health_checks_status_enum" NOT NULL DEFAULT 'unknown', "message" text, "response_time_ms" integer, "error_details" jsonb, "metadata" jsonb, "checked_at" TIMESTAMP NOT NULL DEFAULT now(), "activation_id" uuid, CONSTRAINT "PK_93cdfc939c9e12c003679779f74" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_f44530275a7b97b6ed1aa94485" ON "plugin_health_checks" ("status") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_dabc7b7895abb507028bc624ff" ON "plugin_health_checks" ("checked_at") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."user_login_history_status_enum" AS ENUM('success', 'failed', 'blocked')`,
    );
    await queryRunner.query(
      `CREATE TABLE "user_login_history" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "ip_address" character varying, "user_agent" text, "device_type" character varying, "browser" character varying, "os" character varying, "country" character varying, "city" character varying, "timezone" character varying, "language" character varying, "status" "public"."user_login_history_status_enum" NOT NULL DEFAULT 'success', "failure_reason" text, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "user_id" uuid, CONSTRAINT "PK_cc6cb18451f716b40ed6cd898b1" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_c4df81342f3666093d268f2c33" ON "user_login_history" ("status") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_04107d9d0b3bea1af148198c6a" ON "user_login_history" ("created_at") `,
    );
    await queryRunner.query(
      `CREATE TABLE "password_reset_tokens" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "token" character varying NOT NULL, "expires_at" TIMESTAMP NOT NULL, "is_used" boolean NOT NULL DEFAULT false, "used_at" TIMESTAMP, "ip_address" character varying, "user_agent" text, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "user_id" uuid, CONSTRAINT "UQ_ab673f0e63eac966762155508ee" UNIQUE ("token"), CONSTRAINT "PK_d16bebd73e844c48bca50ff8d3d" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_7c038e5a589b06cbe4320cc88b" ON "password_reset_tokens" ("expires_at") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_ab673f0e63eac966762155508e" ON "password_reset_tokens" ("token") `,
    );
    await queryRunner.query(
      `CREATE TABLE "email_verification_tokens" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "token" character varying NOT NULL, "expires_at" TIMESTAMP NOT NULL, "is_used" boolean NOT NULL DEFAULT false, "used_at" TIMESTAMP, "ip_address" character varying, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "user_id" uuid, CONSTRAINT "UQ_3d1613f95c6a564a3b588d161ae" UNIQUE ("token"), CONSTRAINT "PK_417a095bbed21c2369a6a01ab9a" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_b7c64ecae33a54d3a11a4e6b6e" ON "email_verification_tokens" ("expires_at") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_3d1613f95c6a564a3b588d161a" ON "email_verification_tokens" ("token") `,
    );
    await queryRunner.query(
      `CREATE TABLE "organization_subscriptions" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "is_active" boolean NOT NULL DEFAULT true, "max_calendars" integer NOT NULL DEFAULT '1', "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "organization_id" uuid, CONSTRAINT "REL_ee120ecc7d96135bd947a1ea7a" UNIQUE ("organization_id"), CONSTRAINT "PK_64e17f1dc8ebe056b49e751a494" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "appointment_confirmation_tokens" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "token" character varying NOT NULL, "expires_at" TIMESTAMP NOT NULL, "is_confirmed" boolean NOT NULL DEFAULT false, "confirmed_at" TIMESTAMP, "confirmed_ip" character varying, "confirmation_attempts" integer NOT NULL DEFAULT '0', "created_at" TIMESTAMP NOT NULL DEFAULT now(), "appointment_id" uuid, CONSTRAINT "UQ_5ce0232f6127d6372d94f29c2a0" UNIQUE ("token"), CONSTRAINT "REL_79b0a8c275ecff63919771a639" UNIQUE ("appointment_id"), CONSTRAINT "PK_4845994ff6f5ae1ab34a30a5c9a" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_6ba39e64bc5c710566e26a9c3e" ON "appointment_confirmation_tokens" ("expires_at") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_5ce0232f6127d6372d94f29c2a" ON "appointment_confirmation_tokens" ("token") `,
    );
    await queryRunner.query(
      `CREATE TABLE "appointment_cancellation_tokens" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "token" character varying NOT NULL, "is_cancelled" boolean NOT NULL DEFAULT false, "cancelled_at" TIMESTAMP, "cancellation_reason" text, "cancelled_ip" character varying, "cancelled_by_user" boolean NOT NULL DEFAULT true, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "appointment_id" uuid, CONSTRAINT "UQ_8171dd086dd53a2615175cc9ac5" UNIQUE ("token"), CONSTRAINT "REL_21983a57471c7adf3c0550ccb7" UNIQUE ("appointment_id"), CONSTRAINT "PK_70d0a37a9050ab3c8826e52fccd" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_8171dd086dd53a2615175cc9ac" ON "appointment_cancellation_tokens" ("token") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."appointment_booking_metadata_source_enum" AS ENUM('web', 'mobile', 'api', 'other')`,
    );
    await queryRunner.query(
      `CREATE TABLE "appointment_booking_metadata" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "ip_address" character varying, "user_agent" text, "device_type" character varying, "browser" character varying, "os" character varying, "source" "public"."appointment_booking_metadata_source_enum", "referrer" text, "utm_source" character varying, "utm_medium" character varying, "utm_campaign" character varying, "country" character varying, "city" character varying, "locale" character varying, "timezone" character varying, "additional_data" jsonb, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "appointment_id" uuid, CONSTRAINT "REL_9d046a8e13c27bdb65011ff724" UNIQUE ("appointment_id"), CONSTRAINT "PK_83efdaefacd0d8a8c460a3012c9" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_cfd840199a6e27bb3d54eaff85" ON "appointment_booking_metadata" ("created_at") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_6e9660f48e89286f6749c5770a" ON "appointment_booking_metadata" ("source") `,
    );
    await queryRunner.query(
      `ALTER TABLE "invite_tokens" ADD "expires_at" TIMESTAMP NOT NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_dbc848f3aa354c188f1a7ae2d3" ON "invite_tokens" ("expires_at") `,
    );

    // Drop redundant columns from users table
    await queryRunner.query(
      `ALTER TABLE "users" DROP COLUMN "email_verification_token"`,
    );
    await queryRunner.query(
      `ALTER TABLE "users" DROP COLUMN "email_verification_token_expires"`,
    );
    await queryRunner.query(
      `ALTER TABLE "users" DROP COLUMN "password_reset_token"`,
    );
    await queryRunner.query(
      `ALTER TABLE "users" DROP COLUMN "password_reset_token_expires"`,
    );
    await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "last_login_at"`);
    await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "last_login_ip"`);

    // Drop redundant columns from appointments table
    await queryRunner.query(
      `ALTER TABLE "appointments" DROP COLUMN "confirmation_token"`,
    );
    await queryRunner.query(
      `ALTER TABLE "appointments" DROP COLUMN "confirmation_expires_at"`,
    );
    await queryRunner.query(
      `ALTER TABLE "appointments" DROP COLUMN "cancellation_token"`,
    );
    await queryRunner.query(
      `ALTER TABLE "appointments" DROP COLUMN "cancellation_reason"`,
    );
    await queryRunner.query(`ALTER TABLE "appointments" DROP COLUMN "ip"`);
    await queryRunner.query(
      `ALTER TABLE "appointments" DROP COLUMN "device_type"`,
    );
    await queryRunner.query(
      `ALTER TABLE "appointments" DROP COLUMN "user_agent"`,
    );
    await queryRunner.query(`ALTER TABLE "appointments" DROP COLUMN "source"`);

    // Drop redundant columns from plugin_activations table
    await queryRunner.query(
      `ALTER TABLE "plugin_activations" DROP COLUMN "last_health_check_at"`,
    );
    await queryRunner.query(
      `ALTER TABLE "plugin_activations" DROP COLUMN "last_health_check_result"`,
    );

    // Drop redundant column from organizations table
    await queryRunner.query(`ALTER TABLE "organizations" DROP COLUMN "plan"`);

    await queryRunner.query(
      `ALTER TABLE "plugin_health_checks" ADD CONSTRAINT "FK_fceafd1aa2e5685d14a7e94b0bd" FOREIGN KEY ("activation_id") REFERENCES "plugin_activations"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_login_history" ADD CONSTRAINT "FK_fc5af9fb82dbb8d0afe1076caf1" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "password_reset_tokens" ADD CONSTRAINT "FK_52ac39dd8a28730c63aeb428c9c" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "email_verification_tokens" ADD CONSTRAINT "FK_fdcb77f72f529bf65c95d72a147" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "organization_subscriptions" ADD CONSTRAINT "FK_ee120ecc7d96135bd947a1ea7ae" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "appointment_confirmation_tokens" ADD CONSTRAINT "FK_79b0a8c275ecff63919771a6390" FOREIGN KEY ("appointment_id") REFERENCES "appointments"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "appointment_cancellation_tokens" ADD CONSTRAINT "FK_21983a57471c7adf3c0550ccb72" FOREIGN KEY ("appointment_id") REFERENCES "appointments"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "appointment_booking_metadata" ADD CONSTRAINT "FK_9d046a8e13c27bdb65011ff7244" FOREIGN KEY ("appointment_id") REFERENCES "appointments"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "appointment_booking_metadata" DROP CONSTRAINT "FK_9d046a8e13c27bdb65011ff7244"`,
    );
    await queryRunner.query(
      `ALTER TABLE "appointment_cancellation_tokens" DROP CONSTRAINT "FK_21983a57471c7adf3c0550ccb72"`,
    );
    await queryRunner.query(
      `ALTER TABLE "appointment_confirmation_tokens" DROP CONSTRAINT "FK_79b0a8c275ecff63919771a6390"`,
    );
    await queryRunner.query(
      `ALTER TABLE "organization_subscriptions" DROP CONSTRAINT "FK_ee120ecc7d96135bd947a1ea7ae"`,
    );
    await queryRunner.query(
      `ALTER TABLE "email_verification_tokens" DROP CONSTRAINT "FK_fdcb77f72f529bf65c95d72a147"`,
    );
    await queryRunner.query(
      `ALTER TABLE "password_reset_tokens" DROP CONSTRAINT "FK_52ac39dd8a28730c63aeb428c9c"`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_login_history" DROP CONSTRAINT "FK_fc5af9fb82dbb8d0afe1076caf1"`,
    );
    await queryRunner.query(
      `ALTER TABLE "plugin_health_checks" DROP CONSTRAINT "FK_fceafd1aa2e5685d14a7e94b0bd"`,
    );

    // Restore redundant columns to organizations table
    await queryRunner.query(
      `ALTER TABLE "organizations" ADD "plan" character varying(50) NOT NULL DEFAULT 'free'`,
    );

    // Restore redundant columns to plugin_activations table
    await queryRunner.query(
      `ALTER TABLE "plugin_activations" ADD "last_health_check_at" TIMESTAMP`,
    );
    await queryRunner.query(
      `ALTER TABLE "plugin_activations" ADD "last_health_check_result" jsonb`,
    );

    // Restore redundant columns to appointments table
    await queryRunner.query(
      `ALTER TABLE "appointments" ADD "source" "public"."appointments_source_enum"`,
    );
    await queryRunner.query(
      `ALTER TABLE "appointments" ADD "user_agent" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "appointments" ADD "device_type" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "appointments" ADD "ip" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "appointments" ADD "cancellation_reason" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "appointments" ADD "cancellation_token" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "appointments" ADD "confirmation_expires_at" TIMESTAMP`,
    );
    await queryRunner.query(
      `ALTER TABLE "appointments" ADD "confirmation_token" character varying`,
    );

    // Restore redundant columns to users table
    await queryRunner.query(
      `ALTER TABLE "users" ADD "last_login_ip" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "users" ADD "last_login_at" TIMESTAMP`,
    );
    await queryRunner.query(
      `ALTER TABLE "users" ADD "password_reset_token_expires" TIMESTAMP`,
    );
    await queryRunner.query(
      `ALTER TABLE "users" ADD "password_reset_token" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "users" ADD "email_verification_token_expires" TIMESTAMP`,
    );
    await queryRunner.query(
      `ALTER TABLE "users" ADD "email_verification_token" character varying`,
    );

    await queryRunner.query(
      `DROP INDEX "public"."IDX_dbc848f3aa354c188f1a7ae2d3"`,
    );
    await queryRunner.query(
      `ALTER TABLE "invite_tokens" DROP COLUMN "expires_at"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_6e9660f48e89286f6749c5770a"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_cfd840199a6e27bb3d54eaff85"`,
    );
    await queryRunner.query(`DROP TABLE "appointment_booking_metadata"`);
    await queryRunner.query(
      `DROP TYPE "public"."appointment_booking_metadata_source_enum"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_8171dd086dd53a2615175cc9ac"`,
    );
    await queryRunner.query(`DROP TABLE "appointment_cancellation_tokens"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_5ce0232f6127d6372d94f29c2a"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_6ba39e64bc5c710566e26a9c3e"`,
    );
    await queryRunner.query(`DROP TABLE "appointment_confirmation_tokens"`);
    await queryRunner.query(`DROP TABLE "organization_subscriptions"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_3d1613f95c6a564a3b588d161a"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_b7c64ecae33a54d3a11a4e6b6e"`,
    );
    await queryRunner.query(`DROP TABLE "email_verification_tokens"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_ab673f0e63eac966762155508e"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_7c038e5a589b06cbe4320cc88b"`,
    );
    await queryRunner.query(`DROP TABLE "password_reset_tokens"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_04107d9d0b3bea1af148198c6a"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_c4df81342f3666093d268f2c33"`,
    );
    await queryRunner.query(`DROP TABLE "user_login_history"`);
    await queryRunner.query(
      `DROP TYPE "public"."user_login_history_status_enum"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_dabc7b7895abb507028bc624ff"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_f44530275a7b97b6ed1aa94485"`,
    );
    await queryRunner.query(`DROP TABLE "plugin_health_checks"`);
    await queryRunner.query(
      `DROP TYPE "public"."plugin_health_checks_status_enum"`,
    );
  }
}
