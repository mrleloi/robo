import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1764701694294 implements MigrationInterface {
  name = 'Migration1764701694294';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Step 1: Add columns as nullable first
    await queryRunner.query(
      `ALTER TABLE "users" ADD "company_id" character varying(20)`,
    );
    await queryRunner.query(
      `ALTER TABLE "users" ADD "contact_id" character varying(20)`,
    );

    // Step 2: Update existing users with default company
    // First, get the first company to use as default
    const companies = await queryRunner.query(
      `SELECT id FROM "companies" LIMIT 1`,
    );
    if (companies.length > 0) {
      const defaultCompanyId = companies[0].id;
      await queryRunner.query(
        `UPDATE "users" SET "company_id" = $1 WHERE "company_id" IS NULL`,
        [defaultCompanyId],
      );
    }

    // Step 3: Make company_id NOT NULL after setting default values
    await queryRunner.query(
      `ALTER TABLE "users" ALTER COLUMN "company_id" SET NOT NULL`,
    );

    // Step 4: Add index and foreign keys
    await queryRunner.query(
      `CREATE INDEX "idx_user_company" ON "users" ("company_id") `,
    );
    await queryRunner.query(
      `ALTER TABLE "users" ADD CONSTRAINT "FK_7ae6334059289559722437bcc1c" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "users" ADD CONSTRAINT "FK_c18f5403c9a980196686befd5dc" FOREIGN KEY ("contact_id") REFERENCES "contacts"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "users" DROP CONSTRAINT "FK_c18f5403c9a980196686befd5dc"`,
    );
    await queryRunner.query(
      `ALTER TABLE "users" DROP CONSTRAINT "FK_7ae6334059289559722437bcc1c"`,
    );
    await queryRunner.query(`DROP INDEX "public"."idx_user_company"`);
    await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "contact_id"`);
    await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "company_id"`);
  }
}
