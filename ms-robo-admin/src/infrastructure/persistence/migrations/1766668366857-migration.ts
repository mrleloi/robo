import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1766668366857 implements MigrationInterface {
  name = 'Migration1766668366857';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TYPE "public"."instruments_asset_class_enum" RENAME TO "instruments_asset_class_enum_old"`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."instruments_asset_class_enum" AS ENUM('equity', 'bond', 'fund', 'cash', 'forex', 'deposit', 'structured', 'commodity')`,
    );
    await queryRunner.query(
      `ALTER TABLE "instruments" ALTER COLUMN "asset_class" TYPE "public"."instruments_asset_class_enum" USING "asset_class"::"text"::"public"."instruments_asset_class_enum"`,
    );
    await queryRunner.query(
      `DROP TYPE "public"."instruments_asset_class_enum_old"`,
    );
    await queryRunner.query(
      `ALTER TYPE "public"."instruments_market_enum" RENAME TO "instruments_market_enum_old"`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."instruments_market_enum" AS ENUM('sgx', 'nyse', 'nasdaq', 'hkex', 'lse', 'tse', 'asx', 'tsx', 'ise')`,
    );
    await queryRunner.query(
      `ALTER TABLE "instruments" ALTER COLUMN "market" TYPE "public"."instruments_market_enum" USING "market"::"text"::"public"."instruments_market_enum"`,
    );
    await queryRunner.query(`DROP TYPE "public"."instruments_market_enum_old"`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "public"."instruments_market_enum_old" AS ENUM('sgx', 'nyse', 'nasdaq', 'hkex', 'lse', 'tse', 'asx')`,
    );
    await queryRunner.query(
      `ALTER TABLE "instruments" ALTER COLUMN "market" TYPE "public"."instruments_market_enum_old" USING "market"::"text"::"public"."instruments_market_enum_old"`,
    );
    await queryRunner.query(`DROP TYPE "public"."instruments_market_enum"`);
    await queryRunner.query(
      `ALTER TYPE "public"."instruments_market_enum_old" RENAME TO "instruments_market_enum"`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."instruments_asset_class_enum_old" AS ENUM('equity', 'bond', 'fund', 'cash', 'forex', 'deposit', 'structured')`,
    );
    await queryRunner.query(
      `ALTER TABLE "instruments" ALTER COLUMN "asset_class" TYPE "public"."instruments_asset_class_enum_old" USING "asset_class"::"text"::"public"."instruments_asset_class_enum_old"`,
    );
    await queryRunner.query(
      `DROP TYPE "public"."instruments_asset_class_enum"`,
    );
    await queryRunner.query(
      `ALTER TYPE "public"."instruments_asset_class_enum_old" RENAME TO "instruments_asset_class_enum"`,
    );
  }
}
