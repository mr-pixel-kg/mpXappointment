import { MigrationInterface, QueryRunner } from 'typeorm';

export class Init1769001829368 implements MigrationInterface {
  name = 'Init1769001829368';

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
      `CREATE UNIQUE INDEX "IDX_5ce038bee4f9a4336576ee4e3e" ON "media" ("bucket", "key") WHERE "deletedAt" IS NULL`,
    );
    await queryRunner.query(`CREATE TYPE "public"."users_role_enum" AS ENUM('admin', 'user')`);
    await queryRunner.query(
      `CREATE TABLE "users" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "username" character varying(50) NOT NULL, "email" character varying(255) NOT NULL, "password" character varying(255) NOT NULL, "firstName" character varying(100), "lastName" character varying(100), "role" "public"."users_role_enum" NOT NULL DEFAULT 'user', "language" character varying(10) NOT NULL DEFAULT 'en', "emailVerifiedAt" TIMESTAMP WITH TIME ZONE, "emailVerificationToken" character varying(64), "emailVerificationTokenExpiresAt" TIMESTAMP WITH TIME ZONE, "passwordResetToken" character varying(64), "passwordResetTokenExpiresAt" TIMESTAMP WITH TIME ZONE, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "deletedAt" TIMESTAMP WITH TIME ZONE, "avatar_id" uuid, CONSTRAINT "REL_c3401836efedec3bec459c8f81" UNIQUE ("avatar_id"), CONSTRAINT "PK_a3ffb1c0c8416b9fc6f907b7433" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_bfcfa74a1bc4575ba39ee66e59" ON "users" ("username") WHERE "deletedAt" IS NULL`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_262d8d714a42e664d987714a75" ON "users" ("email") WHERE "deletedAt" IS NULL`,
    );
    await queryRunner.query(
      `CREATE TABLE "availability_overrides" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "start_at" TIMESTAMP NOT NULL, "end_at" TIMESTAMP NOT NULL, "is_available" boolean NOT NULL DEFAULT false, "title" character varying(255), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "calendar_id" uuid, CONSTRAINT "CHK_eaf4891952f75cd3292732d089" CHECK (end_at > start_at), CONSTRAINT "PK_6538072d7a05f95e5c1444a10ba" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_0406c467feb9dad728209ffa11" ON "availability_overrides" ("calendar_id", "start_at", "end_at") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."availability_schedules_day_of_week_enum" AS ENUM('sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday')`,
    );
    await queryRunner.query(
      `CREATE TABLE "availability_schedules" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "day_of_week" "public"."availability_schedules_day_of_week_enum" NOT NULL, "start_time" TIME NOT NULL, "end_time" TIME NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "calendar_id" uuid, CONSTRAINT "CHK_e5e2ea8b8c1c2cf659ad14fe71" CHECK (end_time > start_time), CONSTRAINT "PK_cfb5fcd683ea4ea6bec3183a216" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_2929acf6dbafa3d9bb90e6372d" ON "availability_schedules" ("calendar_id", "day_of_week") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."organization_invitations_role_enum" AS ENUM('owner', 'admin', 'member')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."organization_invitations_status_enum" AS ENUM('pending', 'accepted', 'expired', 'revoked')`,
    );
    await queryRunner.query(
      `CREATE TABLE "organization_invitations" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "organizationId" uuid NOT NULL, "email" character varying(255) NOT NULL, "role" "public"."organization_invitations_role_enum" NOT NULL DEFAULT 'member', "token" character varying(64) NOT NULL, "code" character varying(16) NOT NULL, "status" "public"."organization_invitations_status_enum" NOT NULL DEFAULT 'pending', "expiresAt" TIMESTAMP WITH TIME ZONE NOT NULL, "invitedById" uuid NOT NULL, "acceptedById" uuid, "acceptedAt" TIMESTAMP WITH TIME ZONE, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "deletedAt" TIMESTAMP WITH TIME ZONE, CONSTRAINT "PK_f172f12b8a9ee6584b661f57e24" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_692f521fdb8f9243f088edcadb" ON "organization_invitations" ("email", "status") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_024da793a3a67d2f802e5bdc36" ON "organization_invitations" ("organizationId", "email") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_5e8e4a594376cc959c615bf596" ON "organization_invitations" ("code") WHERE "deletedAt" IS NULL`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_72256a474f447710fc20505642" ON "organization_invitations" ("token") WHERE "deletedAt" IS NULL`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."memberships_role_enum" AS ENUM('owner', 'admin', 'member')`,
    );
    await queryRunner.query(
      `CREATE TABLE "memberships" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "userId" uuid NOT NULL, "organizationId" uuid NOT NULL, "role" "public"."memberships_role_enum" NOT NULL DEFAULT 'member', "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "deletedAt" TIMESTAMP WITH TIME ZONE, CONSTRAINT "PK_25d28bd932097a9e90495ede7b4" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_187d573e43b2c2aa3960df20b7" ON "memberships" ("userId") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_858ed5f8122cc5cb37e1feeff0" ON "memberships" ("organizationId", "role") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_a18660374aea00d370552d61c6" ON "memberships" ("userId", "organizationId") WHERE "deletedAt" IS NULL`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."calendar_plugin_configs_pluginid_enum" AS ENUM('microsoft-calendar')`,
    );
    await queryRunner.query(
      `CREATE TABLE "calendar_plugin_configs" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "pluginId" "public"."calendar_plugin_configs_pluginid_enum" NOT NULL, "isEnabled" boolean NOT NULL DEFAULT true, "config" jsonb NOT NULL DEFAULT '{}', "internalData" jsonb NOT NULL DEFAULT '{}', "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "calendarId" uuid, "organizationPluginConfigId" uuid, CONSTRAINT "PK_3426681e98f31e8e42573fb3139" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_d68c21cb3263d596ee08ab6b8c" ON "calendar_plugin_configs" ("calendarId", "pluginId") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."organization_plugin_configs_pluginid_enum" AS ENUM('microsoft-calendar')`,
    );
    await queryRunner.query(
      `CREATE TABLE "organization_plugin_configs" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "pluginId" "public"."organization_plugin_configs_pluginid_enum" NOT NULL, "isEnabled" boolean NOT NULL DEFAULT false, "config" jsonb NOT NULL DEFAULT '{}', "internalData" jsonb NOT NULL DEFAULT '{}', "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "organizationId" uuid, CONSTRAINT "PK_27681cf50f804860e8f995b44ee" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_24a28aba9c4f003b08d686f0b0" ON "organization_plugin_configs" ("organizationId", "pluginId") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."organization_quota_plugins_pluginid_enum" AS ENUM('microsoft-calendar')`,
    );
    await queryRunner.query(
      `CREATE TABLE "organization_quota_plugins" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "pluginId" "public"."organization_quota_plugins_pluginid_enum" NOT NULL, "isEnabled" boolean NOT NULL DEFAULT true, "provisionedAt" TIMESTAMP WITH TIME ZONE, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "organization_quota_id" uuid, CONSTRAINT "PK_0a37cddccecc287ce4494d19dec" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_e6180e8c8ff195474b1506d6a7" ON "organization_quota_plugins" ("organization_quota_id", "pluginId") `,
    );
    await queryRunner.query(
      `CREATE TABLE "organization_quotas" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "maxUsers" integer NOT NULL DEFAULT '10', "maxCalendars" integer NOT NULL DEFAULT '5', "isActive" boolean NOT NULL DEFAULT true, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "organization_id" uuid, CONSTRAINT "REL_d56d680b1ced473390aff0b5cd" UNIQUE ("organization_id"), CONSTRAINT "PK_f376a0fec66d7bfa82448739adf" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_d56d680b1ced473390aff0b5cd" ON "organization_quotas" ("organization_id") `,
    );
    await queryRunner.query(
      `CREATE TABLE "organizations" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "name" character varying(100) NOT NULL, "slug" character varying(100) NOT NULL, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "deletedAt" TIMESTAMP WITH TIME ZONE, "logo_id" uuid, CONSTRAINT "REL_29ee692bd712423718ef4a04ca" UNIQUE ("logo_id"), CONSTRAINT "PK_6b031fcd0863e3f6b44230163f9" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_adb6b1f28ce089d7bcc03b4ae7" ON "organizations" ("slug") WHERE "deletedAt" IS NULL`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."form_members_role_enum" AS ENUM('owner', 'editor', 'viewer')`,
    );
    await queryRunner.query(
      `CREATE TABLE "form_members" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "role" "public"."form_members_role_enum" NOT NULL DEFAULT 'viewer', "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "formId" uuid, "userId" uuid, CONSTRAINT "PK_752cae7f89fe39e65659fb5273f" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_80fa5fbf35c515bbb89b2bc2fa" ON "form_members" ("formId", "role") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_3ade6aa5646dff6ea4ca69463b" ON "form_members" ("userId") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_3104b76066cf0483776cf7e291" ON "form_members" ("formId", "userId") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."forms_visibility_enum" AS ENUM('private', 'organization')`,
    );
    await queryRunner.query(
      `CREATE TABLE "forms" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "name" character varying(100) NOT NULL, "slug" character varying(100) NOT NULL, "description" character varying(500), "visibility" "public"."forms_visibility_enum" NOT NULL DEFAULT 'private', "isActive" boolean NOT NULL DEFAULT true, "schema" jsonb, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "organizationId" uuid, CONSTRAINT "PK_ba062fd30b06814a60756f233da" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_96d56ed67f0fcd0f40c88605a7" ON "forms" ("organizationId", "slug") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."form_submissions_status_enum" AS ENUM('submitted', 'processing', 'completed', 'failed')`,
    );
    await queryRunner.query(
      `CREATE TABLE "form_submissions" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "data" jsonb NOT NULL, "extractedFields" jsonb, "metadata" jsonb, "status" "public"."form_submissions_status_enum" NOT NULL DEFAULT 'submitted', "submittedAt" TIMESTAMP WITH TIME ZONE, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "calendarFormId" uuid, CONSTRAINT "PK_fb6e1e9f26cda31c358a8a1530e" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_dd20469e1bae6936a70bb499d2" ON "form_submissions" ("calendarFormId") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_0c94c06a816cf713ff0ab1495e" ON "form_submissions" ("submittedAt") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_96af1eadb8d3f90ce2399fe551" ON "form_submissions" ("status") `,
    );
    await queryRunner.query(
      `CREATE TABLE "calendar_forms" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "slug" character varying(100) NOT NULL, "isActive" boolean NOT NULL DEFAULT true, "confirmationRequired" boolean NOT NULL DEFAULT false, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "calendarId" uuid, "formId" uuid, CONSTRAINT "PK_1119b3f745087defa4bcb8aaff1" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_cf3a35234a7daff8e65717b523" ON "calendar_forms" ("slug") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_2e5fb8011fca1ba8c9b26025fe" ON "calendar_forms" ("calendarId", "formId") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."calendar_members_role_enum" AS ENUM('owner', 'editor', 'viewer')`,
    );
    await queryRunner.query(
      `CREATE TABLE "calendar_members" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "role" "public"."calendar_members_role_enum" NOT NULL DEFAULT 'viewer', "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "calendarId" uuid, "userId" uuid, CONSTRAINT "PK_58861b1baef1c96fcd49917cea5" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_d2659a7939ab3a8ec7a37b764b" ON "calendar_members" ("calendarId", "role") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_0e7e38772690501bb6848c2d9a" ON "calendar_members" ("userId") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_ac7a7d5f1e0e9b73876823035c" ON "calendar_members" ("calendarId", "userId") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."calendars_visibility_enum" AS ENUM('private', 'organization')`,
    );
    await queryRunner.query(
      `CREATE TABLE "calendars" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "name" character varying(100) NOT NULL, "slug" character varying(100) NOT NULL, "description" character varying(500), "color" character varying(7), "visibility" "public"."calendars_visibility_enum" NOT NULL DEFAULT 'private', "timezone" character varying(100) NOT NULL DEFAULT 'UTC', "isActive" boolean NOT NULL DEFAULT true, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "organizationId" uuid, "avatar_id" uuid, CONSTRAINT "REL_a77aeaab6c51976b17b4fa0e49" UNIQUE ("avatar_id"), CONSTRAINT "PK_90dc0330e8ec9028e23c290dee8" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_0cc1d4f0b73245718c151f2046" ON "calendars" ("organizationId", "slug") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."appointments_status_enum" AS ENUM('pending', 'confirmed', 'cancelled')`,
    );
    await queryRunner.query(
      `CREATE TABLE "appointments" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "start" TIMESTAMP WITH TIME ZONE NOT NULL, "end" TIMESTAMP WITH TIME ZONE NOT NULL, "status" "public"."appointments_status_enum" NOT NULL DEFAULT 'pending', "attendeeInfo" jsonb, "cancellationReason" text, "cancelledAt" TIMESTAMP WITH TIME ZONE, "confirmedAt" TIMESTAMP WITH TIME ZONE, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "calendarId" uuid, "formSubmissionId" uuid, CONSTRAINT "REL_163b830e01b7deb21cc3932f15" UNIQUE ("formSubmissionId"), CONSTRAINT "PK_4a437a9a27e948726b8bb3e36ad" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_80160c35d0bd89ed3d6484e578" ON "appointments" ("calendarId", "start") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_3007a47d97a542e63b3308a69b" ON "appointments" ("status") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_0ea00dd1da0048ae6f62e8ea56" ON "appointments" ("start", "end") `,
    );
    await queryRunner.query(
      `CREATE TABLE "appointment_confirmation_tokens" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "token" character varying(64) NOT NULL, "expiresAt" TIMESTAMP WITH TIME ZONE NOT NULL, "isUsed" boolean NOT NULL DEFAULT false, "usedAt" TIMESTAMP WITH TIME ZONE, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "appointmentId" uuid, CONSTRAINT "UQ_5ce0232f6127d6372d94f29c2a0" UNIQUE ("token"), CONSTRAINT "REL_e23fa10ad3e3271b3bb1810087" UNIQUE ("appointmentId"), CONSTRAINT "PK_4845994ff6f5ae1ab34a30a5c9a" PRIMARY KEY ("id"))`,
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
      `CREATE TABLE "appointment_cancellation_tokens" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "token" character varying(64) NOT NULL, "expiresAt" TIMESTAMP WITH TIME ZONE, "isUsed" boolean NOT NULL DEFAULT false, "usedAt" TIMESTAMP WITH TIME ZONE, "reason" text, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "appointmentId" uuid, CONSTRAINT "UQ_8171dd086dd53a2615175cc9ac5" UNIQUE ("token"), CONSTRAINT "REL_23a3e2feb7da6d2aa62cc970d2" UNIQUE ("appointmentId"), CONSTRAINT "PK_70d0a37a9050ab3c8826e52fccd" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "users" ADD CONSTRAINT "FK_c3401836efedec3bec459c8f818" FOREIGN KEY ("avatar_id") REFERENCES "media"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "availability_overrides" ADD CONSTRAINT "FK_e2baf00b1549d11fece37d7de76" FOREIGN KEY ("calendar_id") REFERENCES "calendars"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "availability_schedules" ADD CONSTRAINT "FK_c8e2f8635a878d6ed56f5790822" FOREIGN KEY ("calendar_id") REFERENCES "calendars"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "organization_invitations" ADD CONSTRAINT "FK_a36b0344f658384839d0ca39483" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "organization_invitations" ADD CONSTRAINT "FK_42551a8640e76595be597bd4f20" FOREIGN KEY ("invitedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "organization_invitations" ADD CONSTRAINT "FK_4f2d8e8f8c82eef405ead12d956" FOREIGN KEY ("acceptedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "memberships" ADD CONSTRAINT "FK_187d573e43b2c2aa3960df20b78" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "memberships" ADD CONSTRAINT "FK_98d23786d647f0ccf477b3b2867" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "calendar_plugin_configs" ADD CONSTRAINT "FK_c3e19396824f25d0c568cecf985" FOREIGN KEY ("calendarId") REFERENCES "calendars"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "calendar_plugin_configs" ADD CONSTRAINT "FK_97878bee1b81885a7ef42896c25" FOREIGN KEY ("organizationPluginConfigId") REFERENCES "organization_plugin_configs"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "organization_plugin_configs" ADD CONSTRAINT "FK_5a528cd003a34f24d6afa3b4fb3" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "organization_quota_plugins" ADD CONSTRAINT "FK_a2a2800c498dbc596cf63337a43" FOREIGN KEY ("organization_quota_id") REFERENCES "organization_quotas"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "organization_quotas" ADD CONSTRAINT "FK_d56d680b1ced473390aff0b5cd9" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "organizations" ADD CONSTRAINT "FK_29ee692bd712423718ef4a04ca3" FOREIGN KEY ("logo_id") REFERENCES "media"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "form_members" ADD CONSTRAINT "FK_a5bb0f0e2f8c969d518fec64fa6" FOREIGN KEY ("formId") REFERENCES "forms"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "form_members" ADD CONSTRAINT "FK_3ade6aa5646dff6ea4ca69463bb" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "forms" ADD CONSTRAINT "FK_a87d8b0a565a009db5ae5a6bd3a" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "form_submissions" ADD CONSTRAINT "FK_dd20469e1bae6936a70bb499d23" FOREIGN KEY ("calendarFormId") REFERENCES "calendar_forms"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "calendar_forms" ADD CONSTRAINT "FK_67e127e190111ba539e1d19347c" FOREIGN KEY ("calendarId") REFERENCES "calendars"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "calendar_forms" ADD CONSTRAINT "FK_d7b977be475dca630b17ee2d61e" FOREIGN KEY ("formId") REFERENCES "forms"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "calendar_members" ADD CONSTRAINT "FK_29b52714aaf03d00bcab451263b" FOREIGN KEY ("calendarId") REFERENCES "calendars"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "calendar_members" ADD CONSTRAINT "FK_0e7e38772690501bb6848c2d9af" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "calendars" ADD CONSTRAINT "FK_9be4abd3b506e5e76eaa5cad87e" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "calendars" ADD CONSTRAINT "FK_a77aeaab6c51976b17b4fa0e498" FOREIGN KEY ("avatar_id") REFERENCES "media"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "appointments" ADD CONSTRAINT "FK_d3ff65ff81f9694b328cf9e9a8c" FOREIGN KEY ("calendarId") REFERENCES "calendars"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "appointments" ADD CONSTRAINT "FK_163b830e01b7deb21cc3932f158" FOREIGN KEY ("formSubmissionId") REFERENCES "form_submissions"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "appointment_confirmation_tokens" ADD CONSTRAINT "FK_e23fa10ad3e3271b3bb18100873" FOREIGN KEY ("appointmentId") REFERENCES "appointments"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "sessions" ADD CONSTRAINT "FK_57de40bc620f456c7311aa3a1e6" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "audit_logs" ADD CONSTRAINT "FK_2dc33f7f3c22e2e7badafca1d12" FOREIGN KEY ("actorId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "appointment_cancellation_tokens" ADD CONSTRAINT "FK_23a3e2feb7da6d2aa62cc970d22" FOREIGN KEY ("appointmentId") REFERENCES "appointments"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "appointment_cancellation_tokens" DROP CONSTRAINT "FK_23a3e2feb7da6d2aa62cc970d22"`,
    );
    await queryRunner.query(
      `ALTER TABLE "audit_logs" DROP CONSTRAINT "FK_2dc33f7f3c22e2e7badafca1d12"`,
    );
    await queryRunner.query(
      `ALTER TABLE "sessions" DROP CONSTRAINT "FK_57de40bc620f456c7311aa3a1e6"`,
    );
    await queryRunner.query(
      `ALTER TABLE "appointment_confirmation_tokens" DROP CONSTRAINT "FK_e23fa10ad3e3271b3bb18100873"`,
    );
    await queryRunner.query(
      `ALTER TABLE "appointments" DROP CONSTRAINT "FK_163b830e01b7deb21cc3932f158"`,
    );
    await queryRunner.query(
      `ALTER TABLE "appointments" DROP CONSTRAINT "FK_d3ff65ff81f9694b328cf9e9a8c"`,
    );
    await queryRunner.query(
      `ALTER TABLE "calendars" DROP CONSTRAINT "FK_a77aeaab6c51976b17b4fa0e498"`,
    );
    await queryRunner.query(
      `ALTER TABLE "calendars" DROP CONSTRAINT "FK_9be4abd3b506e5e76eaa5cad87e"`,
    );
    await queryRunner.query(
      `ALTER TABLE "calendar_members" DROP CONSTRAINT "FK_0e7e38772690501bb6848c2d9af"`,
    );
    await queryRunner.query(
      `ALTER TABLE "calendar_members" DROP CONSTRAINT "FK_29b52714aaf03d00bcab451263b"`,
    );
    await queryRunner.query(
      `ALTER TABLE "calendar_forms" DROP CONSTRAINT "FK_d7b977be475dca630b17ee2d61e"`,
    );
    await queryRunner.query(
      `ALTER TABLE "calendar_forms" DROP CONSTRAINT "FK_67e127e190111ba539e1d19347c"`,
    );
    await queryRunner.query(
      `ALTER TABLE "form_submissions" DROP CONSTRAINT "FK_dd20469e1bae6936a70bb499d23"`,
    );
    await queryRunner.query(`ALTER TABLE "forms" DROP CONSTRAINT "FK_a87d8b0a565a009db5ae5a6bd3a"`);
    await queryRunner.query(
      `ALTER TABLE "form_members" DROP CONSTRAINT "FK_3ade6aa5646dff6ea4ca69463bb"`,
    );
    await queryRunner.query(
      `ALTER TABLE "form_members" DROP CONSTRAINT "FK_a5bb0f0e2f8c969d518fec64fa6"`,
    );
    await queryRunner.query(
      `ALTER TABLE "organizations" DROP CONSTRAINT "FK_29ee692bd712423718ef4a04ca3"`,
    );
    await queryRunner.query(
      `ALTER TABLE "organization_quotas" DROP CONSTRAINT "FK_d56d680b1ced473390aff0b5cd9"`,
    );
    await queryRunner.query(
      `ALTER TABLE "organization_quota_plugins" DROP CONSTRAINT "FK_a2a2800c498dbc596cf63337a43"`,
    );
    await queryRunner.query(
      `ALTER TABLE "organization_plugin_configs" DROP CONSTRAINT "FK_5a528cd003a34f24d6afa3b4fb3"`,
    );
    await queryRunner.query(
      `ALTER TABLE "calendar_plugin_configs" DROP CONSTRAINT "FK_97878bee1b81885a7ef42896c25"`,
    );
    await queryRunner.query(
      `ALTER TABLE "calendar_plugin_configs" DROP CONSTRAINT "FK_c3e19396824f25d0c568cecf985"`,
    );
    await queryRunner.query(
      `ALTER TABLE "memberships" DROP CONSTRAINT "FK_98d23786d647f0ccf477b3b2867"`,
    );
    await queryRunner.query(
      `ALTER TABLE "memberships" DROP CONSTRAINT "FK_187d573e43b2c2aa3960df20b78"`,
    );
    await queryRunner.query(
      `ALTER TABLE "organization_invitations" DROP CONSTRAINT "FK_4f2d8e8f8c82eef405ead12d956"`,
    );
    await queryRunner.query(
      `ALTER TABLE "organization_invitations" DROP CONSTRAINT "FK_42551a8640e76595be597bd4f20"`,
    );
    await queryRunner.query(
      `ALTER TABLE "organization_invitations" DROP CONSTRAINT "FK_a36b0344f658384839d0ca39483"`,
    );
    await queryRunner.query(
      `ALTER TABLE "availability_schedules" DROP CONSTRAINT "FK_c8e2f8635a878d6ed56f5790822"`,
    );
    await queryRunner.query(
      `ALTER TABLE "availability_overrides" DROP CONSTRAINT "FK_e2baf00b1549d11fece37d7de76"`,
    );
    await queryRunner.query(`ALTER TABLE "users" DROP CONSTRAINT "FK_c3401836efedec3bec459c8f818"`);
    await queryRunner.query(`DROP TABLE "appointment_cancellation_tokens"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_678217ebecd415a0db47435d15"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_8e229d453b21312155c6ab8cfd"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_25eac74c764366df85314a08e6"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_dded90d01882da143ef72396cd"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_c69efb19bf127c97e6740ad530"`);
    await queryRunner.query(`DROP TABLE "audit_logs"`);
    await queryRunner.query(`DROP TYPE "public"."audit_status_enum"`);
    await queryRunner.query(`DROP TYPE "public"."actor_type_enum"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_8b77dd9b97421563f7cdccfea1"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_31be0a69981767c841026c309e"`);
    await queryRunner.query(`DROP TABLE "sessions"`);
    await queryRunner.query(`DROP TABLE "appointment_confirmation_tokens"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_0ea00dd1da0048ae6f62e8ea56"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_3007a47d97a542e63b3308a69b"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_80160c35d0bd89ed3d6484e578"`);
    await queryRunner.query(`DROP TABLE "appointments"`);
    await queryRunner.query(`DROP TYPE "public"."appointments_status_enum"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_0cc1d4f0b73245718c151f2046"`);
    await queryRunner.query(`DROP TABLE "calendars"`);
    await queryRunner.query(`DROP TYPE "public"."calendars_visibility_enum"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_ac7a7d5f1e0e9b73876823035c"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_0e7e38772690501bb6848c2d9a"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_d2659a7939ab3a8ec7a37b764b"`);
    await queryRunner.query(`DROP TABLE "calendar_members"`);
    await queryRunner.query(`DROP TYPE "public"."calendar_members_role_enum"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_2e5fb8011fca1ba8c9b26025fe"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_cf3a35234a7daff8e65717b523"`);
    await queryRunner.query(`DROP TABLE "calendar_forms"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_96af1eadb8d3f90ce2399fe551"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_0c94c06a816cf713ff0ab1495e"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_dd20469e1bae6936a70bb499d2"`);
    await queryRunner.query(`DROP TABLE "form_submissions"`);
    await queryRunner.query(`DROP TYPE "public"."form_submissions_status_enum"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_96d56ed67f0fcd0f40c88605a7"`);
    await queryRunner.query(`DROP TABLE "forms"`);
    await queryRunner.query(`DROP TYPE "public"."forms_visibility_enum"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_3104b76066cf0483776cf7e291"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_3ade6aa5646dff6ea4ca69463b"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_80fa5fbf35c515bbb89b2bc2fa"`);
    await queryRunner.query(`DROP TABLE "form_members"`);
    await queryRunner.query(`DROP TYPE "public"."form_members_role_enum"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_adb6b1f28ce089d7bcc03b4ae7"`);
    await queryRunner.query(`DROP TABLE "organizations"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_d56d680b1ced473390aff0b5cd"`);
    await queryRunner.query(`DROP TABLE "organization_quotas"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_e6180e8c8ff195474b1506d6a7"`);
    await queryRunner.query(`DROP TABLE "organization_quota_plugins"`);
    await queryRunner.query(`DROP TYPE "public"."organization_quota_plugins_pluginid_enum"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_24a28aba9c4f003b08d686f0b0"`);
    await queryRunner.query(`DROP TABLE "organization_plugin_configs"`);
    await queryRunner.query(`DROP TYPE "public"."organization_plugin_configs_pluginid_enum"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_d68c21cb3263d596ee08ab6b8c"`);
    await queryRunner.query(`DROP TABLE "calendar_plugin_configs"`);
    await queryRunner.query(`DROP TYPE "public"."calendar_plugin_configs_pluginid_enum"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_a18660374aea00d370552d61c6"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_858ed5f8122cc5cb37e1feeff0"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_187d573e43b2c2aa3960df20b7"`);
    await queryRunner.query(`DROP TABLE "memberships"`);
    await queryRunner.query(`DROP TYPE "public"."memberships_role_enum"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_72256a474f447710fc20505642"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_5e8e4a594376cc959c615bf596"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_024da793a3a67d2f802e5bdc36"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_692f521fdb8f9243f088edcadb"`);
    await queryRunner.query(`DROP TABLE "organization_invitations"`);
    await queryRunner.query(`DROP TYPE "public"."organization_invitations_status_enum"`);
    await queryRunner.query(`DROP TYPE "public"."organization_invitations_role_enum"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_2929acf6dbafa3d9bb90e6372d"`);
    await queryRunner.query(`DROP TABLE "availability_schedules"`);
    await queryRunner.query(`DROP TYPE "public"."availability_schedules_day_of_week_enum"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_0406c467feb9dad728209ffa11"`);
    await queryRunner.query(`DROP TABLE "availability_overrides"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_262d8d714a42e664d987714a75"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_bfcfa74a1bc4575ba39ee66e59"`);
    await queryRunner.query(`DROP TABLE "users"`);
    await queryRunner.query(`DROP TYPE "public"."users_role_enum"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_5ce038bee4f9a4336576ee4e3e"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_c0cfcdafa2eb41d23322141448"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_9354d2330f75fd47e8e7cfacec"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_c58bf8951c9a6ba9277eebcbf5"`);
    await queryRunner.query(`DROP TABLE "media"`);
  }
}
