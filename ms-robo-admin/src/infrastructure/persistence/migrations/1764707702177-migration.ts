import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1764707702177 implements MigrationInterface {
  name = 'Migration1764707702177';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "question_submissions" DROP CONSTRAINT "FK_31bca5ff51a1966858e4c72c7b5"`,
    );
    await queryRunner.query(
      `ALTER TABLE "question_submissions" ADD CONSTRAINT "UQ_31bca5ff51a1966858e4c72c7b5" UNIQUE ("portfolio_id")`,
    );
    await queryRunner.query(
      `ALTER TABLE "question_submissions" ADD CONSTRAINT "FK_31bca5ff51a1966858e4c72c7b5" FOREIGN KEY ("portfolio_id") REFERENCES "portfolios"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "question_submissions" DROP CONSTRAINT "FK_31bca5ff51a1966858e4c72c7b5"`,
    );
    await queryRunner.query(
      `ALTER TABLE "question_submissions" DROP CONSTRAINT "UQ_31bca5ff51a1966858e4c72c7b5"`,
    );
    await queryRunner.query(
      `ALTER TABLE "question_submissions" ADD CONSTRAINT "FK_31bca5ff51a1966858e4c72c7b5" FOREIGN KEY ("portfolio_id") REFERENCES "portfolios"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }
}
