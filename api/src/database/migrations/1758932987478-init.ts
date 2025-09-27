import { MigrationInterface, QueryRunner } from 'typeorm';

export class Init1758932987478 implements MigrationInterface {
  name = 'Init1758932987478';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "user_profile_pictures" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "file_path" character varying NOT NULL, "file_name" character varying NOT NULL, "mime_type" character varying NOT NULL, "file_size" integer NOT NULL, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "user_id" uuid NOT NULL, "uploaded_by_id" uuid, CONSTRAINT "REL_464d9ad86738142a25e1c5acce" UNIQUE ("user_id"), CONSTRAINT "PK_34906d9b7795e5bfe262873afb8" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."users_role_enum" AS ENUM('admin', 'user')`,
    );
    await queryRunner.query(
      `CREATE TABLE "users" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "first_name" character varying NOT NULL, "last_name" character varying NOT NULL, "email" character varying NOT NULL, "password" character varying NOT NULL, "role" "public"."users_role_enum" NOT NULL DEFAULT 'user', "email_verified" boolean NOT NULL DEFAULT false, "email_verification_token" character varying, "email_verification_token_expires" TIMESTAMP, "password_reset_token" character varying, "password_reset_token_expires" TIMESTAMP, "last_login_at" TIMESTAMP, "last_login_ip" character varying, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "profile_picture_id" uuid, CONSTRAINT "UQ_97672ac88f789774dd47f7c8be3" UNIQUE ("email"), CONSTRAINT "REL_02ec15de199e79a0c46869895f" UNIQUE ("profile_picture_id"), CONSTRAINT "PK_a3ffb1c0c8416b9fc6f907b7433" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "invite_tokens" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "email" character varying NOT NULL, "token" character varying NOT NULL, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "membership_id" uuid, CONSTRAINT "UQ_1b428e1defa2fd21e8f770e93f5" UNIQUE ("token"), CONSTRAINT "REL_6a14a1b52c68e6cc2b7297a8ac" UNIQUE ("membership_id"), CONSTRAINT "PK_5a05a43816424a1abac69e1f8a5" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."memberships_role_enum" AS ENUM('owner', 'admin', 'member')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."memberships_status_enum" AS ENUM('pending', 'active', 'rejected', 'expired')`,
    );
    await queryRunner.query(
      `CREATE TABLE "memberships" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "email" character varying, "role" "public"."memberships_role_enum" NOT NULL DEFAULT 'member', "status" "public"."memberships_status_enum" NOT NULL DEFAULT 'pending', "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "accepted_at" TIMESTAMP, "user_id" uuid, "organization_id" uuid, "invited_by" uuid, CONSTRAINT "UQ_9813b0b021da720330ad22bb372" UNIQUE ("organization_id", "email"), CONSTRAINT "UQ_d43d9c8d18fcd49de0fa44bbd79" UNIQUE ("organization_id", "user_id"), CONSTRAINT "PK_25d28bd932097a9e90495ede7b4" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_e5380c394ec7912046d07b5429" ON "memberships" ("organization_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_458fe165f11453c5788bb98a84" ON "memberships" ("organization_id", "status") `,
    );
    await queryRunner.query(
      `CREATE TABLE "organization_profile_pictures" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "file_path" character varying NOT NULL, "file_name" character varying NOT NULL, "mime_type" character varying NOT NULL, "file_size" integer NOT NULL, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "organization_id" uuid, "uploaded_by_id" uuid, CONSTRAINT "REL_e9ef064b994e61927bf01ec914" UNIQUE ("organization_id"), CONSTRAINT "PK_a0e8181b1d6b31eb1e5dbde8f31" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."form_fields_type_enum" AS ENUM('text', 'textarea', 'number', 'email', 'password', 'date', 'time', 'datetime', 'select', 'radio', 'checkbox', 'switch')`,
    );
    await queryRunner.query(
      `CREATE TABLE "form_fields" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "field_order" integer NOT NULL, "name" character varying(255) NOT NULL, "label" character varying(255) NOT NULL, "type" "public"."form_fields_type_enum" NOT NULL, "required" boolean NOT NULL DEFAULT false, "options" jsonb, "default_value" jsonb, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "step_id" uuid, CONSTRAINT "PK_dc4b73290f2926c3a7d7c92d1e1" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_8e5fa5472655acf71a8a1d32f4" ON "form_fields" ("field_order") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."form_steps_template_enum" AS ENUM('dateTimeSelect', 'contactInfo')`,
    );
    await queryRunner.query(
      `CREATE TABLE "form_steps" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "step_order" integer NOT NULL, "title" character varying(255) NOT NULL, "description" text, "template" "public"."form_steps_template_enum", "config" jsonb, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "form_id" uuid, CONSTRAINT "PK_4eb50e9ce2f611de911af388622" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_080b4c65b6b9c74e7157127076" ON "form_steps" ("step_order") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."appointments_status_enum" AS ENUM('pending', 'confirmed', 'cancelled')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."appointments_source_enum" AS ENUM('web', 'mobile', 'api', 'other')`,
    );
    await queryRunner.query(
      `CREATE TABLE "appointments" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "start" TIMESTAMP NOT NULL, "end" TIMESTAMP NOT NULL, "status" "public"."appointments_status_enum" NOT NULL DEFAULT 'confirmed', "confirmation_token" character varying, "confirmation_expires_at" TIMESTAMP, "ip" character varying, "device_type" character varying, "user_agent" character varying, "source" "public"."appointments_source_enum", "cancellation_reason" character varying, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "calendar_id" uuid, "form_submission_id" uuid, CONSTRAINT "REL_d32063a7953bf7602474d004b8" UNIQUE ("form_submission_id"), CONSTRAINT "PK_4a437a9a27e948726b8bb3e36ad" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_3007a47d97a542e63b3308a69b" ON "appointments" ("status") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_0ea00dd1da0048ae6f62e8ea56" ON "appointments" ("start", "end") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."form_submissions_status_enum" AS ENUM('submitted', 'completed', 'failed')`,
    );
    await queryRunner.query(
      `CREATE TABLE "form_submissions" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "data" jsonb NOT NULL, "metadata" jsonb, "status" "public"."form_submissions_status_enum" NOT NULL DEFAULT 'submitted', "submitted_at" TIMESTAMP, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "form_id" uuid, CONSTRAINT "PK_fb6e1e9f26cda31c358a8a1530e" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_fe5b0ea2db0727411d7274c3d6" ON "form_submissions" ("submitted_at") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_96af1eadb8d3f90ce2399fe551" ON "form_submissions" ("status") `,
    );
    await queryRunner.query(
      `CREATE TABLE "forms" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "name" character varying(255) NOT NULL, "description" text, "settings" jsonb, "tags" text array, "is_active" boolean NOT NULL DEFAULT true, "is_published" boolean NOT NULL DEFAULT false, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "organization_id" uuid, CONSTRAINT "PK_ba062fd30b06814a60756f233da" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_51d3f01aa7e7b3f1f4d5454a60" ON "forms" ("is_published") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_7bd879d7fd42288f41f95cce35" ON "forms" ("is_active") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."contributors_role_enum" AS ENUM('creator', 'manager', 'contributor')`,
    );
    await queryRunner.query(
      `CREATE TABLE "contributors" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "role" "public"."contributors_role_enum", "calendar_id" uuid, "membership_id" uuid, CONSTRAINT "UQ_1fd4e848e95e1d5e62aad471aa6" UNIQUE ("calendar_id", "membership_id"), CONSTRAINT "PK_c94ff4e6bca235dc30625c92c90" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "time_segments" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "rrule" text NOT NULL, "start_time" TIME NOT NULL, "end_time" TIME NOT NULL, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "calendar_id" uuid, CONSTRAINT "PK_42116dbab7b88a9c01df0f6b404" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "calendar_icons" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "file_path" character varying NOT NULL, "file_name" character varying NOT NULL, "mime_type" character varying NOT NULL, "file_size" integer NOT NULL, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "calendar_id" uuid, "uploaded_by_id" uuid, CONSTRAINT "REL_68e22c838f46d8b43916f1f707" UNIQUE ("calendar_id"), CONSTRAINT "PK_7fbf4c22be884ed5df350d458db" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "calendars" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "name" character varying(255) NOT NULL, "slug" character varying(255) NOT NULL, "description" character varying, "is_public" boolean NOT NULL DEFAULT false, "is_active" boolean NOT NULL DEFAULT false, "confirmation_required" boolean NOT NULL DEFAULT false, "tags" text array, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "icon_id" uuid, "organization_id" uuid, "form_id" uuid, CONSTRAINT "UQ_f9d50d55bcfe2c4bf952b833e83" UNIQUE ("slug"), CONSTRAINT "REL_d347ccf3500c540889f3e9e10d" UNIQUE ("icon_id"), CONSTRAINT "PK_90dc0330e8ec9028e23c290dee8" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_a026a7edf530904db807dcc83d" ON "calendars" ("is_active") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_541b79c4f5aaeca036d8b840a7" ON "calendars" ("is_public") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_f9d50d55bcfe2c4bf952b833e8" ON "calendars" ("slug") `,
    );
    await queryRunner.query(
      `CREATE TABLE "organizations" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "name" character varying(255) NOT NULL, "slug" character varying(255) NOT NULL, "description" text, "is_active" boolean NOT NULL DEFAULT true, "color" character varying(50), "plan" character varying(50) NOT NULL DEFAULT 'free', "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "profile_picture" uuid, CONSTRAINT "UQ_963693341bd612aa01ddf3a4b68" UNIQUE ("slug"), CONSTRAINT "REL_ebd733d18a4885d9e852748ffc" UNIQUE ("profile_picture"), CONSTRAINT "PK_6b031fcd0863e3f6b44230163f9" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_9b7ca6d30b94fef571cff87688" ON "organizations" ("name") `,
    );
    await queryRunner.query(
      `CREATE TABLE "plugin_configurations" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "organization_id" uuid NOT NULL, "plugin_name" character varying NOT NULL, "plugin_version" character varying, "credentials" jsonb NOT NULL DEFAULT '{}', "settings" jsonb NOT NULL DEFAULT '{}', "metadata" jsonb DEFAULT '{}', "enabled" boolean NOT NULL DEFAULT true, "last_error" character varying, "last_error_at" TIMESTAMP, "retry_count" integer NOT NULL DEFAULT '0', "max_retries" integer NOT NULL DEFAULT '3', "health_status" character varying NOT NULL DEFAULT 'unknown', "created_by" uuid, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_972d024372f68116633b1240ef9" UNIQUE ("organization_id", "plugin_name"), CONSTRAINT "PK_15158ce3d0507a5e6cb497183da" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_5e2d392be1034e947096996501" ON "plugin_configurations" ("organization_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_eb2e0c447a4c210d937a97122f" ON "plugin_configurations" ("organization_id", "enabled") `,
    );
    await queryRunner.query(
      `CREATE TABLE "plugin_sync_logs" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "plugin_config_id" uuid NOT NULL, "organization_id" uuid NOT NULL, "appointment_id" uuid NOT NULL, "external_id" character varying, "operation_type" character varying NOT NULL, "sync_status" character varying NOT NULL, "message" text, "errors" jsonb, "warnings" jsonb, "metadata" jsonb, "response_time_ms" integer, "retry_attempt" integer NOT NULL DEFAULT '0', "retry_after" TIMESTAMP, "created_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_e61a9db164dd19dbdb1e918de10" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_6bfe36c08bee11619e45b9745d" ON "plugin_sync_logs" ("organization_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_a7bbe4d1228cbe70390dc00e14" ON "plugin_sync_logs" ("appointment_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_0e79b1cf064fc8e545fc512577" ON "plugin_sync_logs" ("organization_id", "created_at") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_86d5db6ef4cfa2aca8fc186b69" ON "plugin_sync_logs" ("plugin_config_id", "created_at") `,
    );
    await queryRunner.query(
      `CREATE TABLE "calendar_plugin_configurations" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "calendar_id" uuid NOT NULL, "organization_id" character varying NOT NULL, "plugin_name" character varying NOT NULL, "plugin_version" character varying, "credentials" jsonb NOT NULL DEFAULT '{}', "settings" jsonb NOT NULL DEFAULT '{}', "metadata" jsonb DEFAULT '{}', "enabled" boolean NOT NULL DEFAULT true, "last_error" character varying, "last_error_at" TIMESTAMP, "retry_count" integer NOT NULL DEFAULT '0', "max_retries" integer NOT NULL DEFAULT '3', "health_status" character varying NOT NULL DEFAULT 'unknown', "created_by" character varying, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_4c709cf7dc2ed8b44c605261b6c" UNIQUE ("calendar_id", "plugin_name"), CONSTRAINT "PK_eccd05ff478c247a60227abf33a" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_57e47fb209698961db1e1cdbb7" ON "calendar_plugin_configurations" ("calendar_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_af798b1c8dfdaea7dfd164efc3" ON "calendar_plugin_configurations" ("organization_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_ce7b01811f64876b64e67fac1d" ON "calendar_plugin_configurations" ("calendar_id", "enabled") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."notifications_type_enum" AS ENUM('general', 'invite', 'alert', 'system', 'organization', 'user')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."notifications_priority_enum" AS ENUM('low', 'normal', 'high', 'urgent')`,
    );
    await queryRunner.query(
      `CREATE TABLE "notifications" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "title" character varying NOT NULL, "message" text NOT NULL, "type" "public"."notifications_type_enum" NOT NULL DEFAULT 'general', "priority" "public"."notifications_priority_enum" NOT NULL DEFAULT 'normal', "payload" jsonb, "read_at" TIMESTAMP, "action_url" text, "expires_at" TIMESTAMP, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP, "membership_id" uuid, "user_id" uuid, CONSTRAINT "PK_6a72c3c0f683f6462415e653c3a" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_fa40303ee133de5af2ff3ac460" ON "notifications" ("membership_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_9a8a82462cab47c73d25f49261" ON "notifications" ("user_id") `,
    );
    await queryRunner.query(
      `CREATE TABLE "appointment_plugin_syncs" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "appointment_id" uuid NOT NULL, "organization_id" uuid NOT NULL, "plugin_name" character varying NOT NULL, "external_id" character varying NOT NULL, "calendar_id" uuid, "last_synced_at" TIMESTAMP NOT NULL, "sync_status" character varying NOT NULL DEFAULT 'synced', "metadata" jsonb, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_a7051e09bfcc611ec930e3a0828" UNIQUE ("appointment_id", "plugin_name", "organization_id"), CONSTRAINT "PK_d1c463e6df66acbf6228a6fc79a" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_4bd06fa6d4126dce1997c55106" ON "appointment_plugin_syncs" ("appointment_id", "plugin_name") `,
    );
    await queryRunner.query(
      `ALTER TABLE "user_profile_pictures" ADD CONSTRAINT "FK_464d9ad86738142a25e1c5acce2" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_profile_pictures" ADD CONSTRAINT "FK_81517f4f4bf359b66821845dfa4" FOREIGN KEY ("uploaded_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "users" ADD CONSTRAINT "FK_02ec15de199e79a0c46869895f4" FOREIGN KEY ("profile_picture_id") REFERENCES "user_profile_pictures"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "invite_tokens" ADD CONSTRAINT "FK_6a14a1b52c68e6cc2b7297a8ac1" FOREIGN KEY ("membership_id") REFERENCES "memberships"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "memberships" ADD CONSTRAINT "FK_7c1e2fdfed4f6838e0c05ae5051" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "memberships" ADD CONSTRAINT "FK_e5380c394ec7912046d07b54290" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "memberships" ADD CONSTRAINT "FK_53f232a87d8aebb77ba3bece65a" FOREIGN KEY ("invited_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "organization_profile_pictures" ADD CONSTRAINT "FK_e9ef064b994e61927bf01ec9141" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "organization_profile_pictures" ADD CONSTRAINT "FK_6227dbfc53eb4a14408f8c466f7" FOREIGN KEY ("uploaded_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "form_fields" ADD CONSTRAINT "FK_c4410b52b9a53ecc79780e43c36" FOREIGN KEY ("step_id") REFERENCES "form_steps"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "form_steps" ADD CONSTRAINT "FK_3b3d1c474edfe91cd7a642a5e33" FOREIGN KEY ("form_id") REFERENCES "forms"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "appointments" ADD CONSTRAINT "FK_1398c0b45fcb8468f610c235edc" FOREIGN KEY ("calendar_id") REFERENCES "calendars"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "appointments" ADD CONSTRAINT "FK_d32063a7953bf7602474d004b80" FOREIGN KEY ("form_submission_id") REFERENCES "form_submissions"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "form_submissions" ADD CONSTRAINT "FK_56176b21d723c3b3344305c48e1" FOREIGN KEY ("form_id") REFERENCES "forms"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "forms" ADD CONSTRAINT "FK_01c3de6bd8ad61f157ea09b48d5" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "contributors" ADD CONSTRAINT "FK_9e325d7a3938ea066c42c63c072" FOREIGN KEY ("calendar_id") REFERENCES "calendars"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "contributors" ADD CONSTRAINT "FK_2a3f14909066d513f88d6c191e2" FOREIGN KEY ("membership_id") REFERENCES "memberships"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "time_segments" ADD CONSTRAINT "FK_b1f76818ba08439b7b51230787c" FOREIGN KEY ("calendar_id") REFERENCES "calendars"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "calendar_icons" ADD CONSTRAINT "FK_68e22c838f46d8b43916f1f7073" FOREIGN KEY ("calendar_id") REFERENCES "calendars"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "calendar_icons" ADD CONSTRAINT "FK_e9758d19bd5b4689b30c54fc134" FOREIGN KEY ("uploaded_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "calendars" ADD CONSTRAINT "FK_d347ccf3500c540889f3e9e10d6" FOREIGN KEY ("icon_id") REFERENCES "calendar_icons"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "calendars" ADD CONSTRAINT "FK_075a36d86f65cd8f4180c2dd241" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "calendars" ADD CONSTRAINT "FK_bf018bdb52d22112ae5be743a94" FOREIGN KEY ("form_id") REFERENCES "forms"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "organizations" ADD CONSTRAINT "FK_ebd733d18a4885d9e852748ffc5" FOREIGN KEY ("profile_picture") REFERENCES "organization_profile_pictures"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "plugin_configurations" ADD CONSTRAINT "FK_5e2d392be1034e9470969965018" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "plugin_configurations" ADD CONSTRAINT "FK_285182b5cd98b38074b88002aa1" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "plugin_sync_logs" ADD CONSTRAINT "FK_ecee28d6469be1a2fe02e92d9b1" FOREIGN KEY ("plugin_config_id") REFERENCES "plugin_configurations"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "plugin_sync_logs" ADD CONSTRAINT "FK_6bfe36c08bee11619e45b9745d5" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "plugin_sync_logs" ADD CONSTRAINT "FK_a7bbe4d1228cbe70390dc00e140" FOREIGN KEY ("appointment_id") REFERENCES "appointments"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "calendar_plugin_configurations" ADD CONSTRAINT "FK_57e47fb209698961db1e1cdbb7c" FOREIGN KEY ("calendar_id") REFERENCES "calendars"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "notifications" ADD CONSTRAINT "FK_fa40303ee133de5af2ff3ac460e" FOREIGN KEY ("membership_id") REFERENCES "memberships"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "notifications" ADD CONSTRAINT "FK_9a8a82462cab47c73d25f49261f" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "appointment_plugin_syncs" ADD CONSTRAINT "FK_1109325370eca023fd995dcc4fe" FOREIGN KEY ("appointment_id") REFERENCES "appointments"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "appointment_plugin_syncs" ADD CONSTRAINT "FK_851a26d0a1b40a06b63cf629409" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "appointment_plugin_syncs" ADD CONSTRAINT "FK_63f2ef89a1f18c76503575dd7d2" FOREIGN KEY ("calendar_id") REFERENCES "calendars"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "appointment_plugin_syncs" DROP CONSTRAINT "FK_63f2ef89a1f18c76503575dd7d2"`,
    );
    await queryRunner.query(
      `ALTER TABLE "appointment_plugin_syncs" DROP CONSTRAINT "FK_851a26d0a1b40a06b63cf629409"`,
    );
    await queryRunner.query(
      `ALTER TABLE "appointment_plugin_syncs" DROP CONSTRAINT "FK_1109325370eca023fd995dcc4fe"`,
    );
    await queryRunner.query(
      `ALTER TABLE "notifications" DROP CONSTRAINT "FK_9a8a82462cab47c73d25f49261f"`,
    );
    await queryRunner.query(
      `ALTER TABLE "notifications" DROP CONSTRAINT "FK_fa40303ee133de5af2ff3ac460e"`,
    );
    await queryRunner.query(
      `ALTER TABLE "calendar_plugin_configurations" DROP CONSTRAINT "FK_57e47fb209698961db1e1cdbb7c"`,
    );
    await queryRunner.query(
      `ALTER TABLE "plugin_sync_logs" DROP CONSTRAINT "FK_a7bbe4d1228cbe70390dc00e140"`,
    );
    await queryRunner.query(
      `ALTER TABLE "plugin_sync_logs" DROP CONSTRAINT "FK_6bfe36c08bee11619e45b9745d5"`,
    );
    await queryRunner.query(
      `ALTER TABLE "plugin_sync_logs" DROP CONSTRAINT "FK_ecee28d6469be1a2fe02e92d9b1"`,
    );
    await queryRunner.query(
      `ALTER TABLE "plugin_configurations" DROP CONSTRAINT "FK_285182b5cd98b38074b88002aa1"`,
    );
    await queryRunner.query(
      `ALTER TABLE "plugin_configurations" DROP CONSTRAINT "FK_5e2d392be1034e9470969965018"`,
    );
    await queryRunner.query(
      `ALTER TABLE "organizations" DROP CONSTRAINT "FK_ebd733d18a4885d9e852748ffc5"`,
    );
    await queryRunner.query(
      `ALTER TABLE "calendars" DROP CONSTRAINT "FK_bf018bdb52d22112ae5be743a94"`,
    );
    await queryRunner.query(
      `ALTER TABLE "calendars" DROP CONSTRAINT "FK_075a36d86f65cd8f4180c2dd241"`,
    );
    await queryRunner.query(
      `ALTER TABLE "calendars" DROP CONSTRAINT "FK_d347ccf3500c540889f3e9e10d6"`,
    );
    await queryRunner.query(
      `ALTER TABLE "calendar_icons" DROP CONSTRAINT "FK_e9758d19bd5b4689b30c54fc134"`,
    );
    await queryRunner.query(
      `ALTER TABLE "calendar_icons" DROP CONSTRAINT "FK_68e22c838f46d8b43916f1f7073"`,
    );
    await queryRunner.query(
      `ALTER TABLE "time_segments" DROP CONSTRAINT "FK_b1f76818ba08439b7b51230787c"`,
    );
    await queryRunner.query(
      `ALTER TABLE "contributors" DROP CONSTRAINT "FK_2a3f14909066d513f88d6c191e2"`,
    );
    await queryRunner.query(
      `ALTER TABLE "contributors" DROP CONSTRAINT "FK_9e325d7a3938ea066c42c63c072"`,
    );
    await queryRunner.query(
      `ALTER TABLE "forms" DROP CONSTRAINT "FK_01c3de6bd8ad61f157ea09b48d5"`,
    );
    await queryRunner.query(
      `ALTER TABLE "form_submissions" DROP CONSTRAINT "FK_56176b21d723c3b3344305c48e1"`,
    );
    await queryRunner.query(
      `ALTER TABLE "appointments" DROP CONSTRAINT "FK_d32063a7953bf7602474d004b80"`,
    );
    await queryRunner.query(
      `ALTER TABLE "appointments" DROP CONSTRAINT "FK_1398c0b45fcb8468f610c235edc"`,
    );
    await queryRunner.query(
      `ALTER TABLE "form_steps" DROP CONSTRAINT "FK_3b3d1c474edfe91cd7a642a5e33"`,
    );
    await queryRunner.query(
      `ALTER TABLE "form_fields" DROP CONSTRAINT "FK_c4410b52b9a53ecc79780e43c36"`,
    );
    await queryRunner.query(
      `ALTER TABLE "organization_profile_pictures" DROP CONSTRAINT "FK_6227dbfc53eb4a14408f8c466f7"`,
    );
    await queryRunner.query(
      `ALTER TABLE "organization_profile_pictures" DROP CONSTRAINT "FK_e9ef064b994e61927bf01ec9141"`,
    );
    await queryRunner.query(
      `ALTER TABLE "memberships" DROP CONSTRAINT "FK_53f232a87d8aebb77ba3bece65a"`,
    );
    await queryRunner.query(
      `ALTER TABLE "memberships" DROP CONSTRAINT "FK_e5380c394ec7912046d07b54290"`,
    );
    await queryRunner.query(
      `ALTER TABLE "memberships" DROP CONSTRAINT "FK_7c1e2fdfed4f6838e0c05ae5051"`,
    );
    await queryRunner.query(
      `ALTER TABLE "invite_tokens" DROP CONSTRAINT "FK_6a14a1b52c68e6cc2b7297a8ac1"`,
    );
    await queryRunner.query(
      `ALTER TABLE "users" DROP CONSTRAINT "FK_02ec15de199e79a0c46869895f4"`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_profile_pictures" DROP CONSTRAINT "FK_81517f4f4bf359b66821845dfa4"`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_profile_pictures" DROP CONSTRAINT "FK_464d9ad86738142a25e1c5acce2"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_4bd06fa6d4126dce1997c55106"`,
    );
    await queryRunner.query(`DROP TABLE "appointment_plugin_syncs"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_9a8a82462cab47c73d25f49261"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_fa40303ee133de5af2ff3ac460"`,
    );
    await queryRunner.query(`DROP TABLE "notifications"`);
    await queryRunner.query(`DROP TYPE "public"."notifications_priority_enum"`);
    await queryRunner.query(`DROP TYPE "public"."notifications_type_enum"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_ce7b01811f64876b64e67fac1d"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_af798b1c8dfdaea7dfd164efc3"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_57e47fb209698961db1e1cdbb7"`,
    );
    await queryRunner.query(`DROP TABLE "calendar_plugin_configurations"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_86d5db6ef4cfa2aca8fc186b69"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_0e79b1cf064fc8e545fc512577"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_a7bbe4d1228cbe70390dc00e14"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_6bfe36c08bee11619e45b9745d"`,
    );
    await queryRunner.query(`DROP TABLE "plugin_sync_logs"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_eb2e0c447a4c210d937a97122f"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_5e2d392be1034e947096996501"`,
    );
    await queryRunner.query(`DROP TABLE "plugin_configurations"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_9b7ca6d30b94fef571cff87688"`,
    );
    await queryRunner.query(`DROP TABLE "organizations"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_f9d50d55bcfe2c4bf952b833e8"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_541b79c4f5aaeca036d8b840a7"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_a026a7edf530904db807dcc83d"`,
    );
    await queryRunner.query(`DROP TABLE "calendars"`);
    await queryRunner.query(`DROP TABLE "calendar_icons"`);
    await queryRunner.query(`DROP TABLE "time_segments"`);
    await queryRunner.query(`DROP TABLE "contributors"`);
    await queryRunner.query(`DROP TYPE "public"."contributors_role_enum"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_7bd879d7fd42288f41f95cce35"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_51d3f01aa7e7b3f1f4d5454a60"`,
    );
    await queryRunner.query(`DROP TABLE "forms"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_96af1eadb8d3f90ce2399fe551"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_fe5b0ea2db0727411d7274c3d6"`,
    );
    await queryRunner.query(`DROP TABLE "form_submissions"`);
    await queryRunner.query(
      `DROP TYPE "public"."form_submissions_status_enum"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_0ea00dd1da0048ae6f62e8ea56"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_3007a47d97a542e63b3308a69b"`,
    );
    await queryRunner.query(`DROP TABLE "appointments"`);
    await queryRunner.query(`DROP TYPE "public"."appointments_source_enum"`);
    await queryRunner.query(`DROP TYPE "public"."appointments_status_enum"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_080b4c65b6b9c74e7157127076"`,
    );
    await queryRunner.query(`DROP TABLE "form_steps"`);
    await queryRunner.query(`DROP TYPE "public"."form_steps_template_enum"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_8e5fa5472655acf71a8a1d32f4"`,
    );
    await queryRunner.query(`DROP TABLE "form_fields"`);
    await queryRunner.query(`DROP TYPE "public"."form_fields_type_enum"`);
    await queryRunner.query(`DROP TABLE "organization_profile_pictures"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_458fe165f11453c5788bb98a84"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_e5380c394ec7912046d07b5429"`,
    );
    await queryRunner.query(`DROP TABLE "memberships"`);
    await queryRunner.query(`DROP TYPE "public"."memberships_status_enum"`);
    await queryRunner.query(`DROP TYPE "public"."memberships_role_enum"`);
    await queryRunner.query(`DROP TABLE "invite_tokens"`);
    await queryRunner.query(`DROP TABLE "users"`);
    await queryRunner.query(`DROP TYPE "public"."users_role_enum"`);
    await queryRunner.query(`DROP TABLE "user_profile_pictures"`);
  }
}
