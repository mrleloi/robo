import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1772142966005 implements MigrationInterface {
  name = 'Migration1772142966005';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "tr_code_accounts" ("created_by" character varying(50), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "created_ip" character varying(50), "updated_by" character varying(50), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_ip" character varying(50), "deleted_at" TIMESTAMP, "id" character varying(20) NOT NULL, "tr_code_id" character varying(20) NOT NULL, "account_id" character varying(20) NOT NULL, CONSTRAINT "uq_tr_code_account" UNIQUE ("tr_code_id", "account_id"), CONSTRAINT "PK_1ce23b75020f44f8ebc2cee06c0" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_tr_code_account_tr_code" ON "tr_code_accounts" ("tr_code_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_tr_code_account_account" ON "tr_code_accounts" ("account_id") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."tr_codes_status_enum" AS ENUM('active', 'inactive', 'pending', 'suspended', 'closed')`,
    );
    await queryRunner.query(
      `CREATE TABLE "tr_codes" ("created_by" character varying(50), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "created_ip" character varying(50), "updated_by" character varying(50), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_ip" character varying(50), "deleted_at" TIMESTAMP, "id" character varying(20) NOT NULL, "code" character varying(50) NOT NULL, "name" character varying(255), "agent_id" character varying(20) NOT NULL, "status" "public"."tr_codes_status_enum" NOT NULL DEFAULT 'active', CONSTRAINT "PK_2e0d1cc55103f17cff33ec0ba33" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_tr_code_agent" ON "tr_codes" ("agent_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_tr_code_status" ON "tr_codes" ("status") `,
    );
    await queryRunner.query(
      `ALTER TABLE "tr_code_accounts" ADD CONSTRAINT "FK_7c0341e4f47f4117df10940253c" FOREIGN KEY ("tr_code_id") REFERENCES "tr_codes"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "tr_code_accounts" ADD CONSTRAINT "FK_1ad2f6315e3b98de58ed395a8e1" FOREIGN KEY ("account_id") REFERENCES "accounts"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "tr_codes" ADD CONSTRAINT "FK_7aa95791d8e8e0d025161d02efe" FOREIGN KEY ("agent_id") REFERENCES "agents"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "tr_codes" DROP CONSTRAINT "FK_7aa95791d8e8e0d025161d02efe"`,
    );
    await queryRunner.query(
      `ALTER TABLE "tr_code_accounts" DROP CONSTRAINT "FK_1ad2f6315e3b98de58ed395a8e1"`,
    );
    await queryRunner.query(
      `ALTER TABLE "tr_code_accounts" DROP CONSTRAINT "FK_7c0341e4f47f4117df10940253c"`,
    );
    await queryRunner.query(`DROP INDEX "public"."idx_tr_code_status"`);
    await queryRunner.query(`DROP INDEX "public"."idx_tr_code_agent"`);
    await queryRunner.query(`DROP TABLE "tr_codes"`);
    await queryRunner.query(`DROP TYPE "public"."tr_codes_status_enum"`);
    await queryRunner.query(
      `DROP INDEX "public"."idx_tr_code_account_account"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."idx_tr_code_account_tr_code"`,
    );
    await queryRunner.query(`DROP TABLE "tr_code_accounts"`);
  }
}
