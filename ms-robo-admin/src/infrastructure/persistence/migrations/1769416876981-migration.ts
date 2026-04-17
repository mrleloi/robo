import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1769416876981 implements MigrationInterface {
  name = 'Migration1769416876981';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "file_attachments" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "key" character varying(500) NOT NULL, "file_name" character varying(255) NOT NULL, "mime_type" character varying(100) NOT NULL, "size" integer NOT NULL, "data" text NOT NULL, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_e834007372620af6a2ceb86eeaa" UNIQUE ("key"), CONSTRAINT "PK_bef6575cd7945bc78f9aca1d233" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "idx_file_attachments_key" ON "file_attachments" ("key") `,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "public"."idx_file_attachments_key"`);
    await queryRunner.query(`DROP TABLE "file_attachments"`);
  }
}
