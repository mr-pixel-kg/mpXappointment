import { MigrationInterface, QueryRunner } from 'typeorm';

export class UnifyMediaTables1761559520000 implements MigrationInterface {
  name = 'UnifyMediaTables1761559520000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "media" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "file_path" character varying NOT NULL,
        "file_name" character varying NOT NULL,
        "mime_type" character varying NOT NULL,
        "file_size" integer NOT NULL,
        "uploaded_by_id" uuid,
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_f4e0fcac36e050de337b670d8bd" PRIMARY KEY ("id")
      )`,
    );

    await queryRunner.query(
      `INSERT INTO "media" ("id", "file_path", "file_name", "mime_type", "file_size", "uploaded_by_id", "created_at", "updated_at")
       SELECT "id", "file_path", "file_name", "mime_type", "file_size", "uploaded_by_id", "created_at", "updated_at"
       FROM "user_profile_pictures"`,
    );

    await queryRunner.query(
      `INSERT INTO "media" ("id", "file_path", "file_name", "mime_type", "file_size", "uploaded_by_id", "created_at", "updated_at")
       SELECT "id", "file_path", "file_name", "mime_type", "file_size", "uploaded_by_id", "created_at", "updated_at"
       FROM "organization_profile_pictures"`,
    );

    await queryRunner.query(
      `INSERT INTO "media" ("id", "file_path", "file_name", "mime_type", "file_size", "uploaded_by_id", "created_at", "updated_at")
       SELECT "id", "file_path", "file_name", "mime_type", "file_size", "uploaded_by_id", "created_at", "updated_at"
       FROM "calendar_icons"`,
    );

    await queryRunner.query(
      `ALTER TABLE "media" ADD CONSTRAINT "FK_0498a52d4d304aa6810d0772208" FOREIGN KEY ("uploaded_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );

    await queryRunner.query(
      `ALTER TABLE "users" DROP CONSTRAINT "FK_02ec15de199e79a0c46869895f4"`,
    );

    await queryRunner.query(
      `ALTER TABLE "users" DROP CONSTRAINT "REL_02ec15de199e79a0c46869895f"`,
    );

    await queryRunner.query(
      `ALTER TABLE "users" ADD CONSTRAINT "FK_02ec15de199e79a0c46869895f4" FOREIGN KEY ("profile_picture_id") REFERENCES "media"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );

    await queryRunner.query(
      `ALTER TABLE "organizations" DROP CONSTRAINT "FK_ebd733d18a4885d9e852748ffc5"`,
    );

    await queryRunner.query(
      `ALTER TABLE "organizations" DROP CONSTRAINT "REL_ebd733d18a4885d9e852748ffc"`,
    );

    await queryRunner.query(
      `ALTER TABLE "organizations" RENAME COLUMN "profile_picture" TO "profile_picture_id"`,
    );

    await queryRunner.query(
      `ALTER TABLE "organizations" ADD CONSTRAINT "FK_d512d0ef9005e76878eba0c58a9" FOREIGN KEY ("profile_picture_id") REFERENCES "media"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );

    await queryRunner.query(
      `ALTER TABLE "calendars" DROP CONSTRAINT "FK_d347ccf3500c540889f3e9e10d6"`,
    );

    await queryRunner.query(
      `ALTER TABLE "calendars" DROP CONSTRAINT "REL_d347ccf3500c540889f3e9e10d"`,
    );

    await queryRunner.query(
      `ALTER TABLE "calendars" ADD CONSTRAINT "FK_d347ccf3500c540889f3e9e10d6" FOREIGN KEY ("icon_id") REFERENCES "media"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );

    await queryRunner.query(
      `ALTER TABLE "user_profile_pictures" DROP CONSTRAINT "FK_464d9ad86738142a25e1c5acce2"`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_profile_pictures" DROP CONSTRAINT "FK_81517f4f4bf359b66821845dfa4"`,
    );
    await queryRunner.query(
      `ALTER TABLE "organization_profile_pictures" DROP CONSTRAINT "FK_e9ef064b994e61927bf01ec9141"`,
    );
    await queryRunner.query(
      `ALTER TABLE "organization_profile_pictures" DROP CONSTRAINT "FK_6227dbfc53eb4a14408f8c466f7"`,
    );
    await queryRunner.query(
      `ALTER TABLE "calendar_icons" DROP CONSTRAINT "FK_68e22c838f46d8b43916f1f7073"`,
    );
    await queryRunner.query(
      `ALTER TABLE "calendar_icons" DROP CONSTRAINT "FK_e9758d19bd5b4689b30c54fc134"`,
    );

    await queryRunner.query(`DROP TABLE "user_profile_pictures"`);
    await queryRunner.query(`DROP TABLE "organization_profile_pictures"`);
    await queryRunner.query(`DROP TABLE "calendar_icons"`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "user_profile_pictures" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "file_path" character varying NOT NULL,
        "file_name" character varying NOT NULL,
        "mime_type" character varying NOT NULL,
        "file_size" integer NOT NULL,
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
        "user_id" uuid NOT NULL,
        "uploaded_by_id" uuid,
        CONSTRAINT "REL_464d9ad86738142a25e1c5acce" UNIQUE ("user_id"),
        CONSTRAINT "PK_34906d9b7795e5bfe262873afb8" PRIMARY KEY ("id")
      )`,
    );

    await queryRunner.query(
      `CREATE TABLE "organization_profile_pictures" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "file_path" character varying NOT NULL,
        "file_name" character varying NOT NULL,
        "mime_type" character varying NOT NULL,
        "file_size" integer NOT NULL,
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
        "organization_id" uuid,
        "uploaded_by_id" uuid,
        CONSTRAINT "REL_e9ef064b994e61927bf01ec914" UNIQUE ("organization_id"),
        CONSTRAINT "PK_a0e8181b1d6b31eb1e5dbde8f31" PRIMARY KEY ("id")
      )`,
    );

    await queryRunner.query(
      `CREATE TABLE "calendar_icons" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "file_path" character varying NOT NULL,
        "file_name" character varying NOT NULL,
        "mime_type" character varying NOT NULL,
        "file_size" integer NOT NULL,
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
        "calendar_id" uuid,
        "uploaded_by_id" uuid,
        CONSTRAINT "REL_68e22c838f46d8b43916f1f707" UNIQUE ("calendar_id"),
        CONSTRAINT "PK_7fbf4c22be884ed5df350d458db" PRIMARY KEY ("id")
      )`,
    );

    await queryRunner.query(
      `INSERT INTO "user_profile_pictures" ("id", "file_path", "file_name", "mime_type", "file_size", "uploaded_by_id", "created_at", "updated_at", "user_id")
       SELECT m."id", m."file_path", m."file_name", m."mime_type", m."file_size", m."uploaded_by_id", m."created_at", m."updated_at", u."id"
       FROM "media" m
       INNER JOIN "users" u ON u."profile_picture_id" = m."id"`,
    );

    await queryRunner.query(
      `INSERT INTO "organization_profile_pictures" ("id", "file_path", "file_name", "mime_type", "file_size", "uploaded_by_id", "created_at", "updated_at", "organization_id")
       SELECT m."id", m."file_path", m."file_name", m."mime_type", m."file_size", m."uploaded_by_id", m."created_at", m."updated_at", o."id"
       FROM "media" m
       INNER JOIN "organizations" o ON o."profile_picture_id" = m."id"`,
    );

    await queryRunner.query(
      `INSERT INTO "calendar_icons" ("id", "file_path", "file_name", "mime_type", "file_size", "uploaded_by_id", "created_at", "updated_at", "calendar_id")
       SELECT m."id", m."file_path", m."file_name", m."mime_type", m."file_size", m."uploaded_by_id", m."created_at", m."updated_at", c."id"
       FROM "media" m
       INNER JOIN "calendars" c ON c."icon_id" = m."id"`,
    );

    await queryRunner.query(
      `ALTER TABLE "users" DROP CONSTRAINT "FK_02ec15de199e79a0c46869895f4"`,
    );
    await queryRunner.query(
      `ALTER TABLE "organizations" DROP CONSTRAINT "FK_d512d0ef9005e76878eba0c58a9"`,
    );
    await queryRunner.query(
      `ALTER TABLE "calendars" DROP CONSTRAINT "FK_d347ccf3500c540889f3e9e10d6"`,
    );

    await queryRunner.query(
      `ALTER TABLE "users" ADD CONSTRAINT "REL_02ec15de199e79a0c46869895f" UNIQUE ("profile_picture_id")`,
    );
    await queryRunner.query(
      `ALTER TABLE "calendars" ADD CONSTRAINT "REL_d347ccf3500c540889f3e9e10d" UNIQUE ("icon_id")`,
    );

    await queryRunner.query(
      `ALTER TABLE "organizations" RENAME COLUMN "profile_picture_id" TO "profile_picture"`,
    );

    await queryRunner.query(
      `ALTER TABLE "organizations" ADD CONSTRAINT "REL_ebd733d18a4885d9e852748ffc" UNIQUE ("profile_picture")`,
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
      `ALTER TABLE "organization_profile_pictures" ADD CONSTRAINT "FK_e9ef064b994e61927bf01ec9141" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "organization_profile_pictures" ADD CONSTRAINT "FK_6227dbfc53eb4a14408f8c466f7" FOREIGN KEY ("uploaded_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "organizations" ADD CONSTRAINT "FK_ebd733d18a4885d9e852748ffc5" FOREIGN KEY ("profile_picture") REFERENCES "organization_profile_pictures"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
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
      `ALTER TABLE "media" DROP CONSTRAINT "FK_0498a52d4d304aa6810d0772208"`,
    );
    await queryRunner.query(`DROP TABLE "media"`);
  }
}
