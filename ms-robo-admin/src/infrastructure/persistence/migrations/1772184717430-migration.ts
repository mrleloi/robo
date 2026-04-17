import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1772184717430 implements MigrationInterface {
  name = 'Migration1772184717430';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "public_holidays" ("created_by" character varying(50), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "created_ip" character varying(50), "updated_by" character varying(50), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_ip" character varying(50), "deleted_at" TIMESTAMP, "id" character varying(20) NOT NULL, "date" date NOT NULL, "name" character varying(255) NOT NULL, "country_code" character varying(10) NOT NULL DEFAULT 'SG', "year" integer NOT NULL, CONSTRAINT "PK_e959831bb7c79c39cc58207c122" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_public_holiday_country_year" ON "public_holidays" ("country_code", "year") `,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_public_holiday_date" ON "public_holidays" ("date") `,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "public"."idx_public_holiday_date"`);
    await queryRunner.query(
      `DROP INDEX "public"."idx_public_holiday_country_year"`,
    );
    await queryRunner.query(`DROP TABLE "public_holidays"`);
  }
}
