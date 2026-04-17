import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1773304590852 implements MigrationInterface {
  name = 'Migration1773304590852';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "users" ADD "keycloak_subject_id" character varying(255)`,
    );
    await queryRunner.query(
      `ALTER TABLE "users" ADD CONSTRAINT "UQ_05c36e88b279814c54363a98a06" UNIQUE ("keycloak_subject_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_users_keycloak_subject_id" ON "users" ("keycloak_subject_id") `,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX "public"."idx_users_keycloak_subject_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "users" DROP CONSTRAINT "UQ_05c36e88b279814c54363a98a06"`,
    );
    await queryRunner.query(
      `ALTER TABLE "users" DROP COLUMN "keycloak_subject_id"`,
    );
  }
}
