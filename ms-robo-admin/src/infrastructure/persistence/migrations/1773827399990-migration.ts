import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1773827399990 implements MigrationInterface {
  name = 'Migration1773827399990';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "tr_code_clients" ("created_by" character varying(50), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "created_ip" character varying(50), "updated_by" character varying(50), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_ip" character varying(50), "deleted_at" TIMESTAMP, "id" character varying(20) NOT NULL, "tr_code_id" character varying(20) NOT NULL, "client_id" character varying(20) NOT NULL, CONSTRAINT "uq_tr_code_client" UNIQUE ("tr_code_id", "client_id"), CONSTRAINT "PK_4562f6b008a435c3cb4bc7f4985" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_tr_code_client_tr_code" ON "tr_code_clients" ("tr_code_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_tr_code_client_client" ON "tr_code_clients" ("client_id") `,
    );
    await queryRunner.query(
      `ALTER TABLE "accounts" ADD "bank_account_number" character varying(30)`,
    );
    await queryRunner.query(
      `ALTER TABLE "accounts" ADD "bank_name" character varying(100)`,
    );
    await queryRunner.query(
      `ALTER TABLE "accounts" ADD "bank_code" character varying(20)`,
    );
    await queryRunner.query(
      `ALTER TABLE "accounts" ADD "beneficiary_name" character varying(100)`,
    );
    await queryRunner.query(
      `ALTER TABLE "tr_code_clients" ADD CONSTRAINT "FK_31d7bd130b789b560cfae34fb66" FOREIGN KEY ("tr_code_id") REFERENCES "tr_codes"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "tr_code_clients" ADD CONSTRAINT "FK_2ad35be94b3c2fde0814769d2a3" FOREIGN KEY ("client_id") REFERENCES "clients"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "tr_code_clients" DROP CONSTRAINT "FK_2ad35be94b3c2fde0814769d2a3"`,
    );
    await queryRunner.query(
      `ALTER TABLE "tr_code_clients" DROP CONSTRAINT "FK_31d7bd130b789b560cfae34fb66"`,
    );
    await queryRunner.query(
      `ALTER TABLE "accounts" DROP COLUMN "beneficiary_name"`,
    );
    await queryRunner.query(`ALTER TABLE "accounts" DROP COLUMN "bank_code"`);
    await queryRunner.query(`ALTER TABLE "accounts" DROP COLUMN "bank_name"`);
    await queryRunner.query(
      `ALTER TABLE "accounts" DROP COLUMN "bank_account_number"`,
    );
    await queryRunner.query(`DROP INDEX "public"."idx_tr_code_client_client"`);
    await queryRunner.query(`DROP INDEX "public"."idx_tr_code_client_tr_code"`);
    await queryRunner.query(`DROP TABLE "tr_code_clients"`);
  }
}
