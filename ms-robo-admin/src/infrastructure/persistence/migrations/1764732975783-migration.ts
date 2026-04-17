import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1764732975783 implements MigrationInterface {
  name = 'Migration1764732975783';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "users" RENAME COLUMN "role" TO "role_id"`,
    );
    await queryRunner.query(
      `ALTER TYPE "public"."users_role_enum" RENAME TO "users_role_id_enum"`,
    );
    await queryRunner.query(
      `CREATE TABLE "roles" ("created_by" character varying(50), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "created_ip" character varying(50), "updated_by" character varying(50), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_ip" character varying(50), "deleted_at" TIMESTAMP, "id" character varying(20) NOT NULL, "name" character varying(100) NOT NULL, "display_name" character varying(255) NOT NULL, "description" text, "is_system" boolean NOT NULL DEFAULT false, "user_type" character varying(20) NOT NULL DEFAULT 'client', CONSTRAINT "UQ_648e3f5447f725579d7d4ffdfb7" UNIQUE ("name"), CONSTRAINT "PK_c1433d71a4838793a49dcad46ab" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_role_name" ON "roles" ("name") `,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_role_user_type" ON "roles" ("user_type") `,
    );
    await queryRunner.query(
      `CREATE TABLE "role_permissions" ("id" character varying(20) NOT NULL, "role_id" character varying(20) NOT NULL, "permission_code" character varying(100) NOT NULL, "resource" character varying(50) NOT NULL, "action" character varying(50) NOT NULL, "scope" character varying(20) NOT NULL DEFAULT 'global', "created_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "uk_role_permission" UNIQUE ("role_id", "permission_code"), CONSTRAINT "PK_84059017c90bfcb701b8fa42297" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_role_permission_role" ON "role_permissions" ("role_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_role_permission_code" ON "role_permissions" ("permission_code") `,
    );
    await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "role_id"`);
    await queryRunner.query(
      `ALTER TABLE "users" ADD "role_id" character varying(20) NOT NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_users_role_id" ON "users" ("role_id") `,
    );
    await queryRunner.query(
      `ALTER TABLE "users" ADD CONSTRAINT "FK_a2cecd1a3531c0b041e29ba46e1" FOREIGN KEY ("role_id") REFERENCES "roles"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "role_permissions" ADD CONSTRAINT "FK_178199805b901ccd220ab7740ec" FOREIGN KEY ("role_id") REFERENCES "roles"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "role_permissions" DROP CONSTRAINT "FK_178199805b901ccd220ab7740ec"`,
    );
    await queryRunner.query(
      `ALTER TABLE "users" DROP CONSTRAINT "FK_a2cecd1a3531c0b041e29ba46e1"`,
    );
    await queryRunner.query(`DROP INDEX "public"."idx_users_role_id"`);
    await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "role_id"`);
    await queryRunner.query(
      `ALTER TABLE "users" ADD "role_id" "public"."users_role_id_enum" NOT NULL DEFAULT 'user'`,
    );
    await queryRunner.query(`DROP INDEX "public"."idx_role_permission_code"`);
    await queryRunner.query(`DROP INDEX "public"."idx_role_permission_role"`);
    await queryRunner.query(`DROP TABLE "role_permissions"`);
    await queryRunner.query(`DROP INDEX "public"."idx_role_user_type"`);
    await queryRunner.query(`DROP INDEX "public"."idx_role_name"`);
    await queryRunner.query(`DROP TABLE "roles"`);
    await queryRunner.query(
      `ALTER TYPE "public"."users_role_id_enum" RENAME TO "users_role_enum"`,
    );
    await queryRunner.query(
      `ALTER TABLE "users" RENAME COLUMN "role_id" TO "role"`,
    );
  }
}
