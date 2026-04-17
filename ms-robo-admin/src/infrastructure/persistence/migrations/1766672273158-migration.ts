import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1766672273158 implements MigrationInterface {
  name = 'Migration1766672273158';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "public"."goals_investment_purpose_enum" AS ENUM('education', 'retirement', 'retirement_income', 'build_wealth')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."goals_withdrawal_method_enum" AS ENUM('lump_sum', 'period')`,
    );
    await queryRunner.query(
      `CREATE TABLE "goals" ("created_by" character varying(50), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "created_ip" character varying(50), "updated_by" character varying(50), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_ip" character varying(50), "deleted_at" TIMESTAMP, "id" character varying(20) NOT NULL, "portfolio_id" character varying(20) NOT NULL, "name" character varying(100) NOT NULL, "investment_purpose" "public"."goals_investment_purpose_enum" NOT NULL, "target_amount" numeric(25,2) NOT NULL, "target_year" integer NOT NULL, "current_value" numeric(25,2) NOT NULL DEFAULT '0', "top_up_amount" numeric(25,2) NOT NULL DEFAULT '0', "annual_contribution" numeric(25,2) NOT NULL DEFAULT '0', "contribution_until_year" integer, "withdrawal_method" "public"."goals_withdrawal_method_enum" NOT NULL, "withdrawal_period_years" integer, CONSTRAINT "uk_goal_portfolio" UNIQUE ("portfolio_id"), CONSTRAINT "REL_082f292bad2529a97381eb087b" UNIQUE ("portfolio_id"), CONSTRAINT "PK_26e17b251afab35580dff769223" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "goals" ADD CONSTRAINT "FK_082f292bad2529a97381eb087b3" FOREIGN KEY ("portfolio_id") REFERENCES "portfolios"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "goals" DROP CONSTRAINT "FK_082f292bad2529a97381eb087b3"`,
    );
    await queryRunner.query(`DROP TABLE "goals"`);
    await queryRunner.query(
      `DROP TYPE "public"."goals_withdrawal_method_enum"`,
    );
    await queryRunner.query(
      `DROP TYPE "public"."goals_investment_purpose_enum"`,
    );
  }
}
