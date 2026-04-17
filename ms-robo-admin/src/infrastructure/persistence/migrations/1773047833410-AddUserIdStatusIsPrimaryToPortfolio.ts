import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddUserIdStatusIsPrimaryToPortfolio1773047833410
  implements MigrationInterface
{
  name = 'AddUserIdStatusIsPrimaryToPortfolio1773047833410';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            ALTER TABLE "portfolios"
            ADD "user_id" character varying(20)
        `);
    await queryRunner.query(`
            CREATE TYPE "public"."portfolios_status_enum" AS ENUM('draft', 'active', 'rebalancing', 'closed')
        `);
    await queryRunner.query(`
            ALTER TABLE "portfolios"
            ADD "status" "public"."portfolios_status_enum" NOT NULL DEFAULT 'active'
        `);
    await queryRunner.query(`
            ALTER TABLE "portfolios"
            ADD "is_primary" boolean NOT NULL DEFAULT false
        `);
    await queryRunner.query(`
            CREATE INDEX "idx_portfolio_user" ON "portfolios" ("user_id")
        `);
    await queryRunner.query(`
            CREATE INDEX "idx_portfolio_status" ON "portfolios" ("status")
        `);
    await queryRunner.query(`
            ALTER TABLE "portfolios"
            ADD CONSTRAINT "FK_57fba72db5ac40768b40f0ecfa1" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            ALTER TABLE "portfolios" DROP CONSTRAINT "FK_57fba72db5ac40768b40f0ecfa1"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."idx_portfolio_status"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."idx_portfolio_user"
        `);
    await queryRunner.query(`
            ALTER TABLE "portfolios" DROP COLUMN "is_primary"
        `);
    await queryRunner.query(`
            ALTER TABLE "portfolios" DROP COLUMN "status"
        `);
    await queryRunner.query(`
            DROP TYPE "public"."portfolios_status_enum"
        `);
    await queryRunner.query(`
            ALTER TABLE "portfolios" DROP COLUMN "user_id"
        `);
  }
}
