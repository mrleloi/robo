import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1764699128757 implements MigrationInterface {
  name = 'Migration1764699128757';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "profile_numbers" ("type" character varying(20) NOT NULL, "code" character varying(100) NOT NULL, "description" character varying(500), "last_number" integer NOT NULL DEFAULT '0', "prefix" character varying(8), "postfix" character varying(8), "length" integer NOT NULL DEFAULT '20', "updated_by" character varying(50) NOT NULL, "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_ip" character varying(50) NOT NULL, CONSTRAINT "PK_a44134032282b76e8d12efb1b7c" PRIMARY KEY ("type", "code"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_profile_num_type" ON "profile_numbers" ("type") `,
    );
    await queryRunner.query(
      `CREATE TABLE "system_parameters" ("created_by" character varying(50), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "created_ip" character varying(50), "updated_by" character varying(50), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_ip" character varying(50), "deleted_at" TIMESTAMP, "id" uuid NOT NULL DEFAULT uuid_generate_v4(), "type" character varying(50) NOT NULL, "code" character varying(200) NOT NULL, "company_id" uuid, "branch_id" uuid, "description" character varying(500), "value" character varying(1000) NOT NULL, CONSTRAINT "uk_sys_param" UNIQUE ("type", "code", "company_id", "branch_id"), CONSTRAINT "PK_aa5092b6c74cc30dfcd959ce14a" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_sys_param_type" ON "system_parameters" ("type") `,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_sys_param_code" ON "system_parameters" ("code") `,
    );
    await queryRunner.query(
      `CREATE TABLE "field_properties" ("created_by" character varying(50), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "created_ip" character varying(50), "updated_by" character varying(50), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_ip" character varying(50), "deleted_at" TIMESTAMP, "id" uuid NOT NULL DEFAULT uuid_generate_v4(), "type" character varying(50) NOT NULL, "value" character varying(200) NOT NULL, "description" character varying(500), "sequence" integer, "is_default" boolean NOT NULL DEFAULT false, CONSTRAINT "uk_field_property_type_value" UNIQUE ("type", "value"), CONSTRAINT "PK_66344be659a670618ed97a403d6" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_field_property_type" ON "field_properties" ("type") `,
    );
    await queryRunner.query(
      `CREATE TABLE "audit_logs" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "code" character varying(20) NOT NULL, "line_no" integer NOT NULL DEFAULT '1', "action_object" character varying(300), "action" character varying(100), "before_value" jsonb, "after_value" jsonb, "ed_flag" boolean NOT NULL DEFAULT true, "created_by" character varying(50), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "created_ip" character varying(50), CONSTRAINT "uk_audit_log_code_line" UNIQUE ("code", "line_no"), CONSTRAINT "PK_1bb179d048bbc581caa3b013439" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_audit_log_code" ON "audit_logs" ("code") `,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_audit_log_object" ON "audit_logs" ("action_object") `,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_audit_log_action" ON "audit_logs" ("action") `,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_audit_log_created_by" ON "audit_logs" ("created_by") `,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_audit_log_created_at" ON "audit_logs" ("created_at") `,
    );
    await queryRunner.query(
      `CREATE TABLE "countries" ("created_by" character varying(50), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "created_ip" character varying(50), "updated_by" character varying(50), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_ip" character varying(50), "deleted_at" TIMESTAMP, "code" character varying(5) NOT NULL, "name" character varying(255) NOT NULL, CONSTRAINT "PK_b47cbb5311bad9c9ae17b8c1eda" PRIMARY KEY ("code"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "questions" ("created_by" character varying(50), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "created_ip" character varying(50), "updated_by" character varying(50), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_ip" character varying(50), "deleted_at" TIMESTAMP, "id" character varying(20) NOT NULL, "company_id" character varying(20) NOT NULL, "name" character varying(255), "display_name" character varying(255), "description" character varying(500), "score" numeric(25,7), "parent_id" character varying(20), "page" character varying(20), "sequence" integer, "question_num" character varying(5), "question_detail" text, "answer_type" character varying(20), "answer_default" character varying(500), "answer_expression" character varying(100), "answer_validator" character varying(500), "message" character varying(200), "answer_options" jsonb, CONSTRAINT "PK_08a6d4b0f49ff300bf3a0ca60ac" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_question_company" ON "questions" ("company_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_question_parent" ON "questions" ("parent_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_question_page" ON "questions" ("page") `,
    );
    await queryRunner.query(
      `CREATE TABLE "question_submissions" ("created_by" character varying(50), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "created_ip" character varying(50), "updated_by" character varying(50), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_ip" character varying(50), "deleted_at" TIMESTAMP, "id" character varying(20) NOT NULL, "user_id" character varying(20) NOT NULL, "account_id" character varying(20), "question_goal" character varying(100) NOT NULL, "answer_date" TIMESTAMP NOT NULL, "user_override" boolean NOT NULL DEFAULT false, "portfolio_id" character varying(20), "email_status" character varying(20), CONSTRAINT "uk_ques_submission" UNIQUE ("user_id", "account_id", "question_goal", "answer_date"), CONSTRAINT "PK_b32734237757e1302d0ef01b3ce" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_ques_sub_user" ON "question_submissions" ("user_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_ques_sub_account" ON "question_submissions" ("account_id") `,
    );
    await queryRunner.query(
      `CREATE TABLE "question_conditions" ("created_by" character varying(50), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "created_ip" character varying(50), "updated_by" character varying(50), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_ip" character varying(50), "deleted_at" TIMESTAMP, "id" character varying(20) NOT NULL, "question_id" character varying(20) NOT NULL, "depends_on_question_id" character varying(20) NOT NULL, "required_answer" character varying(500) NOT NULL, "condition_mode" character varying(20) NOT NULL DEFAULT 'AND', CONSTRAINT "uk_question_condition" UNIQUE ("question_id", "depends_on_question_id", "required_answer"), CONSTRAINT "PK_de877b8b5e11d8f50d101236dfa" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "question_answers" ("created_by" character varying(50), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "created_ip" character varying(50), "updated_by" character varying(50), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_ip" character varying(50), "deleted_at" TIMESTAMP, "id" character varying(20) NOT NULL, "submission_id" character varying(20) NOT NULL, "question_id" character varying(20) NOT NULL, "answer" character varying(500) NOT NULL, CONSTRAINT "uk_question_answer" UNIQUE ("submission_id", "question_id"), CONSTRAINT "PK_5257525a7773e5159714a3eb13c" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."portfolios_risk_level_enum" AS ENUM('low', 'medium', 'high')`,
    );
    await queryRunner.query(
      `CREATE TABLE "portfolios" ("created_by" character varying(50), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "created_ip" character varying(50), "updated_by" character varying(50), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_ip" character varying(50), "deleted_at" TIMESTAMP, "id" character varying(20) NOT NULL, "name" character varying(255), "description" character varying(500), "company_id" character varying(20) NOT NULL, "agent_id" character varying(20), "risk_level" "public"."portfolios_risk_level_enum" NOT NULL, CONSTRAINT "PK_488aa6e9b219d1d9087126871ae" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_portfolio_company" ON "portfolios" ("company_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_portfolio_risk" ON "portfolios" ("risk_level") `,
    );
    await queryRunner.query(
      `CREATE TABLE "portfolio_details" ("created_by" character varying(50), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "created_ip" character varying(50), "updated_by" character varying(50), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_ip" character varying(50), "deleted_at" TIMESTAMP, "id" character varying(20) NOT NULL, "portfolio_id" character varying(20) NOT NULL, "line_id" integer NOT NULL, "name" character varying(255), "instrument_id" character varying(20), "asset_class" character varying(20), "market" character varying(20), "weightage" numeric(25,7), CONSTRAINT "uk_portfolio_detail" UNIQUE ("portfolio_id", "line_id"), CONSTRAINT "PK_e7d8a1ec5001b8d839c0951a583" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_model_portfolio_dtl_portfolio" ON "portfolio_details" ("portfolio_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_model_portfolio_dtl_asset_class" ON "portfolio_details" ("asset_class") `,
    );
    await queryRunner.query(
      `CREATE TABLE "branches" ("created_by" character varying(50), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "created_ip" character varying(50), "updated_by" character varying(50), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_ip" character varying(50), "deleted_at" TIMESTAMP, "id" character varying(20) NOT NULL, "company_id" character varying(20) NOT NULL, "name" character varying(255) NOT NULL, "old_name" character varying(40), "contact_id" character varying(20), CONSTRAINT "PK_7f37d3b42defea97f1df0d19535" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_branch_company" ON "branches" ("company_id") `,
    );
    await queryRunner.query(
      `CREATE TABLE "companies" ("created_by" character varying(50), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "created_ip" character varying(50), "updated_by" character varying(50), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_ip" character varying(50), "deleted_at" TIMESTAMP, "id" character varying(20) NOT NULL, "name" character varying(255) NOT NULL, "register_no" character varying(14), "contact_id" character varying(20), "logo_path" character varying(255), "website" character varying(255), CONSTRAINT "PK_d4bc3e82a314fa9e29f652c2c22" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."agents_trade_source_enum" AS ENUM('bloomberg', 'reuters', 'internal', 'manual')`,
    );
    await queryRunner.query(
      `CREATE TABLE "agents" ("created_by" character varying(50), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "created_ip" character varying(50), "updated_by" character varying(50), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_ip" character varying(50), "deleted_at" TIMESTAMP, "id" character varying(20) NOT NULL, "branch_id" character varying(20) NOT NULL, "name" character varying(255), "short_name" character varying(50), "nric" character varying(30), "contact_id" character varying(20), "trade_group" character varying(20), "trade_source" "public"."agents_trade_source_enum" NOT NULL DEFAULT 'internal', "parent_id" character varying(20), "user_id" character varying(20), CONSTRAINT "PK_9c653f28ae19c5884d5baf6a1d9" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_agent_branch" ON "agents" ("branch_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_agent_trade_source" ON "agents" ("trade_source") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."prices_source_enum" AS ENUM('bloomberg', 'reuters', 'internal', 'manual')`,
    );
    await queryRunner.query(
      `CREATE TABLE "prices" ("created_by" character varying(50), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "created_ip" character varying(50), "updated_by" character varying(50), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_ip" character varying(50), "deleted_at" TIMESTAMP, "id" character varying(20) NOT NULL, "instrument_id" character varying(20) NOT NULL, "trade_date" TIMESTAMP NOT NULL, "closing_price" numeric(25,7) NOT NULL, "open_price" numeric(25,7), "high_price" numeric(25,7), "low_price" numeric(25,7), "volume" bigint, "source" "public"."prices_source_enum", CONSTRAINT "uk_price_instrument_date" UNIQUE ("instrument_id", "trade_date"), CONSTRAINT "PK_2e40b9e4e631a53cd514d82ccd2" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_price_instrument" ON "prices" ("instrument_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_price_trade_date" ON "prices" ("trade_date") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."instruments_asset_class_enum" AS ENUM('equity', 'bond', 'fund', 'cash', 'forex', 'deposit', 'structured')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."instruments_market_enum" AS ENUM('sgx', 'nyse', 'nasdaq', 'hkex', 'lse', 'tse', 'asx')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."instruments_product_type_enum" AS ENUM('common_stock', 'preferred_stock', 'etf', 'mutual_fund', 'government_bond', 'corporate_bond', 'reit', 'warrant')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."instruments_risk_level_enum" AS ENUM('low', 'medium', 'high')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."instruments_status_enum" AS ENUM('active', 'inactive', 'pending', 'suspended', 'closed')`,
    );
    await queryRunner.query(
      `CREATE TABLE "instruments" ("created_by" character varying(50), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "created_ip" character varying(50), "updated_by" character varying(50), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_ip" character varying(50), "deleted_at" TIMESTAMP, "id" character varying(20) NOT NULL, "short_name" character varying(200) NOT NULL, "name" character varying(255) NOT NULL, "ticker" character varying(100), "asset_class" "public"."instruments_asset_class_enum", "market" "public"."instruments_market_enum", "product_class" character varying(20), "product_type" "public"."instruments_product_type_enum", "sector" character varying(20), "risk_level" "public"."instruments_risk_level_enum", "currency" character varying(5), "isin" character varying(100), "size" integer, "expiry_date" date, "status" "public"."instruments_status_enum", CONSTRAINT "PK_44d772c3199b38559c5fb666eb6" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_instrument_ticker" ON "instruments" ("ticker") `,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_instrument_asset_class" ON "instruments" ("asset_class") `,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_instrument_market" ON "instruments" ("market") `,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_instrument_currency" ON "instruments" ("currency") `,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_instrument_isin" ON "instruments" ("isin") `,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_instrument_status" ON "instruments" ("status") `,
    );
    await queryRunner.query(
      `CREATE TABLE "currencies" ("created_by" character varying(50), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "created_ip" character varying(50), "updated_by" character varying(50), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_ip" character varying(50), "deleted_at" TIMESTAMP, "code" character varying(5) NOT NULL, "name" character varying(5) NOT NULL, "description" character varying(500), CONSTRAINT "PK_9f8d0972aeeb5a2277e40332d29" PRIMARY KEY ("code"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "import_batches" ("created_by" character varying(50), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "created_ip" character varying(50), "updated_by" character varying(50), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_ip" character varying(50), "deleted_at" TIMESTAMP, "id" uuid NOT NULL DEFAULT uuid_generate_v4(), "import_type" character varying(50) NOT NULL, "file_name" character varying(255) NOT NULL, "status" character varying(20) NOT NULL, "total_records" integer NOT NULL DEFAULT '0', "processed_records" integer NOT NULL DEFAULT '0', "error_records" integer NOT NULL DEFAULT '0', "started_at" TIMESTAMP, "completed_at" TIMESTAMP, "error_message" text, CONSTRAINT "PK_6162597a2576c03e04bb2c1a2dd" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_imp_batch_type" ON "import_batches" ("import_type") `,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_imp_batch_status" ON "import_batches" ("status") `,
    );
    await queryRunner.query(
      `CREATE TABLE "import_batch_details" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "batch_id" uuid NOT NULL, "line_number" integer NOT NULL, "data" jsonb NOT NULL, "status" character varying(20) NOT NULL, "error_message" text, "processed_at" TIMESTAMP, CONSTRAINT "PK_d934a75d7014c350c4cb015f389" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_imp_detail_batch" ON "import_batch_details" ("batch_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_imp_detail_status" ON "import_batch_details" ("status") `,
    );
    await queryRunner.query(
      `CREATE TABLE "imp_instruments" ("created_by" character varying(50), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "created_ip" character varying(50), "updated_by" character varying(50), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_ip" character varying(50), "deleted_at" TIMESTAMP, "code" character varying(20) NOT NULL, "trade_source_ref_code" character varying(200) NOT NULL, "ref_code" character varying(50) NOT NULL, "short_name" character varying(200) NOT NULL, "name" character varying(255) NOT NULL, "asset_class_ref_code" character varying(200), "market_ref_code" character varying(200), "product_class_ref_code" character varying(200), "product_type_ref_code" character varying(200), "sector_ref_code" character varying(200), "risk_level_ref_code" character varying(200), "currency" character varying(5) NOT NULL, "isin" character varying(100), "record_status" character varying(20) NOT NULL, "remarks" character varying(500), CONSTRAINT "PK_026305984e27fb9031ce3a07885" PRIMARY KEY ("code"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_imp_inst_trd_src" ON "imp_instruments" ("trade_source_ref_code") `,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_imp_inst_ref" ON "imp_instruments" ("ref_code") `,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_imp_inst_status" ON "imp_instruments" ("record_status") `,
    );
    await queryRunner.query(
      `CREATE TABLE "imp_exch_rates" ("created_by" character varying(50), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "created_ip" character varying(50), "updated_by" character varying(50), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_ip" character varying(50), "deleted_at" TIMESTAMP, "code" character varying(20) NOT NULL, "trade_source_ref_code" character varying(200) NOT NULL, "trans_date" TIMESTAMP NOT NULL, "last_biz_date" character varying(20) NOT NULL, "currency" character varying(5) NOT NULL, "avg_rate" numeric(25,7), "buy_rate" numeric(25,7) NOT NULL, "sell_rate" numeric(25,7), "record_status" character varying(20) NOT NULL, "remarks" character varying(500), CONSTRAINT "PK_3b213654070cb205bd01bf4e34f" PRIMARY KEY ("code"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_imp_exr_trd_src" ON "imp_exch_rates" ("trade_source_ref_code") `,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_imp_exr_curr" ON "imp_exch_rates" ("currency") `,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_imp_exr_status" ON "imp_exch_rates" ("record_status") `,
    );
    await queryRunner.query(
      `CREATE TABLE "imp_clients" ("created_by" character varying(50), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "created_ip" character varying(50), "updated_by" character varying(50), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_ip" character varying(50), "deleted_at" TIMESTAMP, "code" character varying(20) NOT NULL, "trade_source_ref_code" character varying(200) NOT NULL, "trade_group_ref_code" character varying(50), "agent_ref_code" character varying(50), "account_ref_code" character varying(50) NOT NULL, "acc_grp_ref_code" character varying(50), "acc_grp_desc" character varying(500), "account_name" character varying(255), "sub_account_name" character varying(255), "account_status" character varying(50), "account_category" character varying(50), "account_auth_name" character varying(255), "agent_parent_ref_code" character varying(50), "officer_name" character varying(100), "referrer" character varying(100), "customer_ref_code" character varying(50), "customer_name" character varying(255), "customer_country" character varying(5), "customer_nric" character varying(50), "customer_ref_code_j1" character varying(50), "customer_name_j1" character varying(255), "customer_country_j1" character varying(5), "customer_nric_j1" character varying(50), "customer_ref_code_j2" character varying(50), "customer_name_j2" character varying(255), "customer_country_j2" character varying(5), "customer_nric_j2" character varying(50), "tel1_country" character varying(5), "tel1" character varying(25), "tel2_country" character varying(5), "tel2" character varying(25), "email" character varying(100), "account_open_date" character varying(30), "account_close_date" character varying(30), "date_of_birth" character varying(30), "addr1" character varying(40), "addr2" character varying(40), "addr3" character varying(40), "addr4" character varying(40), "addr5" character varying(40), "state" character varying(40), "postcode" character varying(10), "country" character varying(30), "last_biz_date" TIMESTAMP, "action" character varying(50), "record_status" character varying(20) NOT NULL, "remarks" character varying(500), "stmt_print_type" character varying(5), CONSTRAINT "PK_246498940d7aba184d41e651f83" PRIMARY KEY ("code"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_imp_clnt_trd_src" ON "imp_clients" ("trade_source_ref_code") `,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_imp_clnt_acc" ON "imp_clients" ("account_ref_code") `,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_imp_clnt_status" ON "imp_clients" ("record_status") `,
    );
    await queryRunner.query(
      `CREATE TABLE "imp_agents" ("created_by" character varying(50), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "created_ip" character varying(50), "updated_by" character varying(50), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_ip" character varying(50), "deleted_at" TIMESTAMP, "code" character varying(20) NOT NULL, "trade_source_ref_code" character varying(200) NOT NULL, "agent_ref_code" character varying(50) NOT NULL, "email" character varying(100), "country" character varying(5), "nric" character varying(50), "record_status" character varying(20) NOT NULL, "remarks" character varying(500), CONSTRAINT "PK_2ceeb5dea424c691547b5bb8b57" PRIMARY KEY ("code"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_imp_agt_trd_src" ON "imp_agents" ("trade_source_ref_code") `,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_imp_agt_ref" ON "imp_agents" ("agent_ref_code") `,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_imp_agt_status" ON "imp_agents" ("record_status") `,
    );
    await queryRunner.query(
      `CREATE TABLE "imp_accounts" ("created_by" character varying(50), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "created_ip" character varying(50), "updated_by" character varying(50), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_ip" character varying(50), "deleted_at" TIMESTAMP, "code" character varying(20) NOT NULL, "trade_source_ref_code" character varying(200) NOT NULL, "officer_id" character varying(50), "account_ref_code" character varying(50) NOT NULL, "account_status" character varying(50), "account_name" character varying(255), "account_open_date" character varying(20), "date_of_birth" character varying(20), "agent_ref_code" character varying(50), "tel1" character varying(25), "tel2" character varying(25), "email" character varying(100), "addr1" character varying(40), "addr2" character varying(40), "addr3" character varying(40), "addr4" character varying(40), "addr5" character varying(40), "state" character varying(40), "postcode" character varying(10), "country" character varying(30), "record_status" character varying(20) NOT NULL, "remarks" character varying(500), CONSTRAINT "PK_113b3f7c30b73d74faf1ceabe3f" PRIMARY KEY ("code"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_imp_acc_trd_src" ON "imp_accounts" ("trade_source_ref_code") `,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_imp_acc_ref" ON "imp_accounts" ("account_ref_code") `,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_imp_acc_status" ON "imp_accounts" ("record_status") `,
    );
    await queryRunner.query(
      `CREATE TABLE "imp_acc_settlements" ("created_by" character varying(50), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "created_ip" character varying(50), "updated_by" character varying(50), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_ip" character varying(50), "deleted_at" TIMESTAMP, "code" character varying(20) NOT NULL, "trade_source_ref_code" character varying(200) NOT NULL, "account_ref_code" character varying(50) NOT NULL, "stl_trans_date" TIMESTAMP NOT NULL, "stl_trans_ref_code" character varying(50) NOT NULL, "due_date" TIMESTAMP NOT NULL, "agent_ref_code" character varying(50), "instrument_ref_code" character varying(50), "market_ref_code" character varying(50), "acc_grp_ref_code" character varying(50), "account_name" character varying(255), "agent_name" character varying(255), "instrument_name" character varying(255), "market_name" character varying(200), "acc_grp_name" character varying(200), "f_currency" character varying(5), "b_currency" character varying(5), "t_currency" character varying(5), "fb_curr_rate" numeric(25,7), "bt_curr_rate" numeric(25,7), "ft_curr_rate" numeric(25,7), "f_settle_amt" numeric(25,7), "b_settle_amt" numeric(25,7), "t_settle_amt" numeric(25,7), "stl_trans_code" character varying(10), "stl_trans_sub_code" character varying(10), "stl_trans_ref_suffix" character varying(10), "stl_trans_desc" character varying(500), "record_status" character varying(20) NOT NULL, "remarks" character varying(500), CONSTRAINT "PK_5146aec121e7a70a7a84e379e62" PRIMARY KEY ("code"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_imp_stl_trd_src" ON "imp_acc_settlements" ("trade_source_ref_code") `,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_imp_stl_acc" ON "imp_acc_settlements" ("account_ref_code") `,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_imp_stl_status" ON "imp_acc_settlements" ("record_status") `,
    );
    await queryRunner.query(
      `CREATE TABLE "imp_acc_movements" ("created_by" character varying(50), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "created_ip" character varying(50), "updated_by" character varying(50), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_ip" character varying(50), "deleted_at" TIMESTAMP, "code" character varying(20) NOT NULL, "trade_source_ref_code" character varying(200) NOT NULL, "account_ref_code" character varying(50) NOT NULL, "trans_date" TIMESTAMP NOT NULL, "trans_ref_code" character varying(50) NOT NULL, "agent_ref_code" character varying(50), "instrument_ref_code" character varying(50), "market_ref_code" character varying(50), "acc_grp_ref_code" character varying(50), "account_name" character varying(255), "agent_name" character varying(255), "instrument_name" character varying(255), "market" character varying(200), "acc_grp_name" character varying(200), "f_currency" character varying(5), "b_currency" character varying(5), "t_currency" character varying(5), "fb_curr_rate" numeric(25,7), "bt_curr_rate" numeric(25,7), "ft_curr_rate" numeric(25,7), "trans_code" character varying(10), "trans_sub_code" character varying(10), "trans_ref_suffix" character varying(10), "trans_desc" character varying(500), "settle_mode" character varying(10), "charge_code" character varying(10), "counter_party" character varying(100), "quantity" numeric(25,7), "f_price" numeric(25,7), "f_brokerage" numeric(25,7), "f_charges" numeric(25,7), "f_amount" numeric(25,7), "b_price" numeric(25,7), "b_brokerage" numeric(25,7), "b_charges" numeric(25,7), "b_amount" numeric(25,7), "t_price" numeric(25,7), "t_brokerage" numeric(25,7), "t_charges" numeric(25,7), "t_amount" numeric(25,7), "prc_date" TIMESTAMP, "trans_status" character varying(20) NOT NULL, "p_trans_code" character varying(20), "p_trans_sub_code" character varying(20), "p_trans_ref_no" character varying(50), "p_trans_ref_suffix" character varying(20), "rel_doc_no" character varying(50), "e_trans_code" character varying(20), "e_desc" character varying(500), "record_status" character varying(20) NOT NULL, "remarks" character varying(500), CONSTRAINT "PK_5bc0a9b6e6c645a014973be1990" PRIMARY KEY ("code"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_imp_movt_trd_src" ON "imp_acc_movements" ("trade_source_ref_code") `,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_imp_movt_acc" ON "imp_acc_movements" ("account_ref_code") `,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_imp_movt_trans_status" ON "imp_acc_movements" ("trans_status") `,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_imp_movt_status" ON "imp_acc_movements" ("record_status") `,
    );
    await queryRunner.query(
      `CREATE TABLE "imp_acc_holdings" ("created_by" character varying(50), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "created_ip" character varying(50), "updated_by" character varying(50), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_ip" character varying(50), "deleted_at" TIMESTAMP, "code" character varying(20) NOT NULL, "trade_source_ref_code" character varying(200) NOT NULL, "trans_date" TIMESTAMP NOT NULL, "account_ref_code" character varying(50) NOT NULL, "market_ref_code" character varying(50) NOT NULL, "instrument_ref_code" character varying(50) NOT NULL, "product_class_ref_code" character varying(50), "acc_grp_ref_code" character varying(50), "isin" character varying(100), "ticker" character varying(100), "account_name" character varying(255), "market_name" character varying(200), "instrument_name" character varying(255), "product_class_name" character varying(200), "acc_grp_name" character varying(200), "share_pool_ref_code" character varying(5), "counter_party" character varying(100), "f_currency" character varying(5) NOT NULL, "b_currency" character varying(5), "fb_curr_rate" numeric(25,7), "quantity" numeric(25,7) NOT NULL, "f_last_done_price" numeric(25,7), "b_last_done_price" numeric(25,7), "last_biz_date" character varying(20), "f_value" numeric(25,7), "b_value" numeric(25,7), "record_status" character varying(20) NOT NULL, "remarks" character varying(500), CONSTRAINT "PK_0656a70d7a62232c4700ebeb963" PRIMARY KEY ("code"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_imp_hld_trd_src" ON "imp_acc_holdings" ("trade_source_ref_code") `,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_imp_hld_acc" ON "imp_acc_holdings" ("account_ref_code") `,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_imp_hld_inst" ON "imp_acc_holdings" ("instrument_ref_code") `,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_imp_hld_status" ON "imp_acc_holdings" ("record_status") `,
    );
    await queryRunner.query(
      `CREATE TABLE "imp_acc_balances" ("created_by" character varying(50), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "created_ip" character varying(50), "updated_by" character varying(50), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_ip" character varying(50), "deleted_at" TIMESTAMP, "code" character varying(20) NOT NULL, "trade_source_ref_code" character varying(200) NOT NULL, "account_ref_code" character varying(50) NOT NULL, "trans_date" TIMESTAMP NOT NULL, "acc_grp_ref_code" character varying(50), "account_name" character varying(255), "acc_grp_name" character varying(200), "last_biz_date" character varying(20), "f_currency" character varying(5), "b_currency" character varying(5), "fb_curr_rate" numeric(25,7), "f_amount" numeric(25,7), "b_amount" numeric(25,7), "record_status" character varying(20) NOT NULL, "remarks" character varying(500), CONSTRAINT "PK_aef8d046b25a0885bacd802baf4" PRIMARY KEY ("code"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_imp_bal_trd_src" ON "imp_acc_balances" ("trade_source_ref_code") `,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_imp_bal_acc" ON "imp_acc_balances" ("account_ref_code") `,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_imp_bal_status" ON "imp_acc_balances" ("record_status") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."users_role_enum" AS ENUM('user', 'trading-representative', 'staff', 'back-office-user', 'system-administrator')`,
    );
    await queryRunner.query(
      `CREATE TABLE "users" ("id" character varying(20) NOT NULL, "username" character varying NOT NULL, "password" character varying, "firstName" character varying, "lastName" character varying, "role" "public"."users_role_enum" NOT NULL DEFAULT 'user', "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), "deletedAt" TIMESTAMP, CONSTRAINT "UQ_fe0bb3f6520ee0469504521e710" UNIQUE ("username"), CONSTRAINT "PK_a3ffb1c0c8416b9fc6f907b7433" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_5372672fbfd1677205e0ce3ece" ON "users" ("firstName") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_af99afb7cf88ce20aff6977e68" ON "users" ("lastName") `,
    );
    await queryRunner.query(
      `CREATE TABLE "sessions" ("id" character varying(20) NOT NULL, "hash" character varying NOT NULL, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), "deletedAt" TIMESTAMP, "user_id" character varying(20), CONSTRAINT "PK_3238ef96f18b355b671619111bc" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_085d540d9f418cfbdc7bd55bb1" ON "sessions" ("user_id") `,
    );
    await queryRunner.query(
      `CREATE TABLE "currency_rates" ("created_by" character varying(50), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "created_ip" character varying(50), "updated_by" character varying(50), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_ip" character varying(50), "deleted_at" TIMESTAMP, "id" character varying(20) NOT NULL, "trade_source" character varying(20) NOT NULL, "from_currency" character varying(5) NOT NULL, "to_currency" character varying(5) NOT NULL, "effective_date" TIMESTAMP NOT NULL, "currency_unit" numeric(25,7) NOT NULL, "avg_rate" numeric(25,7), "buy_rate" numeric(25,7) NOT NULL, "sell_rate" numeric(25,7) NOT NULL, "source" character varying(50), CONSTRAINT "uk_curr_rate" UNIQUE ("trade_source", "from_currency", "to_currency", "effective_date"), CONSTRAINT "PK_43636e55d92705f102d2a6e75a0" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_curr_rate_trade_source" ON "currency_rates" ("trade_source") `,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_curr_rate_from" ON "currency_rates" ("from_currency") `,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_curr_rate_to" ON "currency_rates" ("to_currency") `,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_curr_rate_date" ON "currency_rates" ("effective_date") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."corporate_actions_type_enum" AS ENUM('dividend', 'stock_dividend', 'stock_split', 'consolidation', 'rights_issue', 'bonus_issue', 'merger', 'acquisition')`,
    );
    await queryRunner.query(
      `CREATE TABLE "corporate_actions" ("id" character varying(20) NOT NULL, "instrument_id" character varying(20) NOT NULL, "type" "public"."corporate_actions_type_enum" NOT NULL, "effectiveDate" date NOT NULL, "announcementDate" date, "ratio" character varying(50), "details" jsonb, "processed" boolean NOT NULL DEFAULT false, "processedAt" TIMESTAMP, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_48691f38beae5aa6ed6d907fea5" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_corporate_action_type" ON "corporate_actions" ("type") `,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_corporate_action_processed" ON "corporate_actions" ("processed", "effectiveDate") `,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_corporate_action_instrument_date" ON "corporate_actions" ("instrument_id", "effectiveDate") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."account_movements_trade_source_enum" AS ENUM('bloomberg', 'reuters', 'internal', 'manual')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."account_movements_trans_status_enum" AS ENUM('new', 'pending', 'partial_fill', 'filled', 'cancelled', 'rejected', 'expired')`,
    );
    await queryRunner.query(
      `CREATE TABLE "account_movements" ("created_by" character varying(50), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "created_ip" character varying(50), "updated_by" character varying(50), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_ip" character varying(50), "deleted_at" TIMESTAMP, "id" character varying(20) NOT NULL, "import_code" character varying(20), "trade_source" "public"."account_movements_trade_source_enum" NOT NULL, "account_id" character varying(20) NOT NULL, "last_biz_date" TIMESTAMP NOT NULL, "trans_ref_code" character varying(50) NOT NULL, "agent_id" character varying(20), "instrument_id" character varying(20), "f_currency" character varying(5), "b_currency" character varying(5), "t_currency" character varying(5), "fb_curr_rate" numeric(25,7), "bt_curr_rate" numeric(25,7), "ft_curr_rate" numeric(25,7), "trans_code" character varying(10), "trans_sub_code" character varying(10), "trans_ref_suffix" character varying(10), "trans_desc" character varying(500), "settle_mode" character varying(10), "charge_code" character varying(10), "counter_party" character varying(100), "quantity" numeric(25,7), "f_price" numeric(25,7), "f_brokerage" numeric(25,7), "f_charges" numeric(25,7), "f_amount" numeric(25,7), "b_price" numeric(25,7), "b_brokerage" numeric(25,7), "b_charges" numeric(25,7), "b_amount" numeric(25,7), "t_price" numeric(25,7), "t_brokerage" numeric(25,7), "t_charges" numeric(25,7), "t_amount" numeric(25,7), "due_date" TIMESTAMP, "prc_date" TIMESTAMP, "trans_status" "public"."account_movements_trans_status_enum" NOT NULL DEFAULT 'pending', "parent_id" character varying(20), "rel_doc_no" character varying(50), "e_trans_code" character varying(20), "e_desc" character varying(500), "remarks" character varying(500), CONSTRAINT "uk_acc_movement" UNIQUE ("trade_source", "account_id", "last_biz_date", "trans_ref_code"), CONSTRAINT "PK_c926e307c87d5729d5d85b6db1e" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_acc_movt_trade_source" ON "account_movements" ("trade_source") `,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_acc_movt_account" ON "account_movements" ("account_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_acc_movt_biz_date" ON "account_movements" ("last_biz_date") `,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_acc_movt_trans_ref" ON "account_movements" ("trans_ref_code") `,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_acc_movt_instrument" ON "account_movements" ("instrument_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_acc_movt_trans_code" ON "account_movements" ("trans_code") `,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_acc_movt_status" ON "account_movements" ("trans_status") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."account_holdings_trade_source_enum" AS ENUM('bloomberg', 'reuters', 'internal', 'manual')`,
    );
    await queryRunner.query(
      `CREATE TABLE "account_holdings" ("created_by" character varying(50), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "created_ip" character varying(50), "updated_by" character varying(50), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_ip" character varying(50), "deleted_at" TIMESTAMP, "id" character varying(20) NOT NULL, "import_code" character varying(20), "trade_source" "public"."account_holdings_trade_source_enum" NOT NULL, "account_id" character varying(20) NOT NULL, "last_biz_date" TIMESTAMP NOT NULL, "instrument_id" character varying(20) NOT NULL, "counter_party" character varying(100), "f_currency" character varying(5) NOT NULL, "b_currency" character varying(5) NOT NULL, "fb_curr_rate" numeric(25,7) NOT NULL, "quantity" numeric(25,7) NOT NULL, "f_last_done_price" numeric(25,7) NOT NULL, "b_last_done_price" numeric(25,7) NOT NULL, "f_value" numeric(25,7), "b_value" numeric(25,7), CONSTRAINT "uk_acc_holding" UNIQUE ("trade_source", "account_id", "last_biz_date", "instrument_id"), CONSTRAINT "PK_a821eedcc9bfd501024c6a1e3e8" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_acc_holding_trade_source" ON "account_holdings" ("trade_source") `,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_acc_holding_account" ON "account_holdings" ("account_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_acc_holding_biz_date" ON "account_holdings" ("last_biz_date") `,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_acc_holding_instrument" ON "account_holdings" ("instrument_id") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."account_balances_trade_source_enum" AS ENUM('bloomberg', 'reuters', 'internal', 'manual')`,
    );
    await queryRunner.query(
      `CREATE TABLE "account_balances" ("created_by" character varying(50), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "created_ip" character varying(50), "updated_by" character varying(50), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_ip" character varying(50), "deleted_at" TIMESTAMP, "id" character varying(20) NOT NULL, "import_code" character varying(20), "trade_source" "public"."account_balances_trade_source_enum" NOT NULL, "account_id" character varying(20) NOT NULL, "last_biz_date" TIMESTAMP NOT NULL, "f_currency" character varying(5) NOT NULL, "b_currency" character varying(5) NOT NULL, "fb_curr_rate" numeric(25,7) NOT NULL, "f_amount" numeric(25,7) NOT NULL, "b_amount" numeric(25,7) NOT NULL, CONSTRAINT "uk_acc_balance" UNIQUE ("trade_source", "account_id", "last_biz_date", "f_currency"), CONSTRAINT "PK_919c1ceca951a4fd7b93532a3b1" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_acc_balance_trade_source" ON "account_balances" ("trade_source") `,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_acc_balance_account" ON "account_balances" ("account_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_acc_balance_biz_date" ON "account_balances" ("last_biz_date") `,
    );
    await queryRunner.query(
      `CREATE TABLE "permission" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "code" character varying(100) NOT NULL, "resource" character varying(50) NOT NULL, "action" character varying(50) NOT NULL, "scope" character varying(20) NOT NULL, "description" character varying, "isActive" boolean NOT NULL DEFAULT true, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_30e166e8c6359970755c5727a23" UNIQUE ("code"), CONSTRAINT "PK_3b8b97af9d9d8807e41e6f48362" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_30e166e8c6359970755c5727a2" ON "permission" ("code") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_a54f03e458b32ac6811fee6332" ON "permission" ("resource") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_a0d4e2293cfdb1bbe8ed456ef5" ON "permission" ("resource", "action", "scope") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."role_permission_role_enum" AS ENUM('user', 'trading-representative', 'staff', 'back-office-user', 'system-administrator')`,
    );
    await queryRunner.query(
      `CREATE TABLE "role_permission" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "role" "public"."role_permission_role_enum" NOT NULL, "permission_id" uuid NOT NULL, "isActive" boolean NOT NULL DEFAULT true, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_f0859bd4b4e72a4d5139aba7b9f" UNIQUE ("role", "permission_id"), CONSTRAINT "PK_96c8f1fd25538d3692024115b47" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_64e5f40bfdde9ea2955ba56910" ON "role_permission" ("role") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."clients_status_enum" AS ENUM('active', 'inactive', 'pending', 'suspended', 'closed')`,
    );
    await queryRunner.query(
      `CREATE TABLE "clients" ("created_by" character varying(50), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "created_ip" character varying(50), "updated_by" character varying(50), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_ip" character varying(50), "deleted_at" TIMESTAMP, "id" character varying(20) NOT NULL, "name" character varying(255), "short_name" character varying(70), "nric" character varying(30), "passport_no" character varying(30), "gender" character varying(20), "race" character varying(20), "religion" character varying(20), "country" character varying(5), "annual_income" numeric(25,7), "epf_no" character varying(20), "date_of_birth" date, "contact_id" character varying(20), "user_id" character varying(20), "status" "public"."clients_status_enum" NOT NULL DEFAULT 'active', CONSTRAINT "PK_f1ab7cf3a5714dbc6bb4e1c28a4" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_client_nric" ON "clients" ("nric") `,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_client_user" ON "clients" ("user_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_client_status" ON "clients" ("status") `,
    );
    await queryRunner.query(
      `CREATE TABLE "client_accounts" ("created_by" character varying(50), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "created_ip" character varying(50), "updated_by" character varying(50), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_ip" character varying(50), "deleted_at" TIMESTAMP, "id" character varying(20) NOT NULL, "client_id" character varying(20) NOT NULL, "account_id" character varying(20) NOT NULL, "approve_mode" character varying(20) NOT NULL, "priority" integer NOT NULL, CONSTRAINT "uk_client_account" UNIQUE ("client_id", "account_id"), CONSTRAINT "PK_898675c6623c65db56223166cce" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_clnt_acc_client" ON "client_accounts" ("client_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_clnt_acc_account" ON "client_accounts" ("account_id") `,
    );
    await queryRunner.query(
      `CREATE TABLE "contacts" ("created_by" character varying(50), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "created_ip" character varying(50), "updated_by" character varying(50), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_ip" character varying(50), "deleted_at" TIMESTAMP, "id" character varying(20) NOT NULL, "name" character varying(255) NOT NULL, "rel_code" character varying(20), "tel1_country" character varying(5), "tel1" character varying(25), "tel2_country" character varying(5), "tel2" character varying(25), "fax_no" character varying(25), "email" character varying(100), "addr1" character varying(200), "addr2" character varying(40), "addr3" character varying(40), "addr4" character varying(40), "addr5" character varying(40), "postcode" character varying(10), "state" character varying(40), "country" character varying(5), CONSTRAINT "PK_b99cd40cfd66a99f1571f4f72e6" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_contact_email" ON "contacts" ("email") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."accounts_status_enum" AS ENUM('active', 'inactive', 'pending', 'suspended', 'closed')`,
    );
    await queryRunner.query(
      `CREATE TABLE "accounts" ("created_by" character varying(50), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "created_ip" character varying(50), "updated_by" character varying(50), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_ip" character varying(50), "deleted_at" TIMESTAMP, "id" character varying(20) NOT NULL, "agent_id" character varying(20), "name" character varying(255), "short_name" character varying(70), "account_group_id" character varying(20) NOT NULL, "external_account_id" character varying(100), "open_date" date, "contact_id" character varying(20), "status" "public"."accounts_status_enum" NOT NULL DEFAULT 'active', "statement_print_type" character varying(20), CONSTRAINT "PK_5a7a02c20412299d198e097a8fe" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_account_agent" ON "accounts" ("agent_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_account_group" ON "accounts" ("account_group_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_account_status" ON "accounts" ("status") `,
    );
    await queryRunner.query(
      `CREATE TABLE "account_requests" ("created_by" character varying(50), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "created_ip" character varying(50), "updated_by" character varying(50), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_ip" character varying(50), "deleted_at" TIMESTAMP, "id" character varying(20) NOT NULL, "account_id" character varying(20) NOT NULL, "requester_id" character varying(20), "request_type" character varying(30) NOT NULL, "request_date" TIMESTAMP NOT NULL, "status" character varying(30) NOT NULL, "amount" numeric(25,7), "currency" character varying(5), "details" jsonb, "approver_id" character varying(20), "approved_at" TIMESTAMP, "rejection_reason" text, "processed_at" TIMESTAMP, "expires_at" TIMESTAMP, CONSTRAINT "PK_d64de2bc3d07c4e3bba400a5561" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_acc_req_account" ON "account_requests" ("account_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_acc_req_requester" ON "account_requests" ("requester_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_acc_req_request_type" ON "account_requests" ("request_type") `,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_acc_req_status" ON "account_requests" ("status") `,
    );
    await queryRunner.query(
      `CREATE TABLE "account_groups" ("created_by" character varying(50), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "created_ip" character varying(50), "updated_by" character varying(50), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_ip" character varying(50), "deleted_at" TIMESTAMP, "id" character varying(20) NOT NULL, "name" character varying(200), "category" character varying(20), "trade_source" character varying(20), CONSTRAINT "PK_297ac55323f43dcee271a4b10a1" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_acc_grp_trade_source" ON "account_groups" ("trade_source") `,
    );
    await queryRunner.query(
      `ALTER TABLE "questions" ADD CONSTRAINT "FK_722a223195079a0c7fdb05faa02" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "questions" ADD CONSTRAINT "FK_5f4b1514be0b737b652d3f0bb93" FOREIGN KEY ("parent_id") REFERENCES "questions"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "question_submissions" ADD CONSTRAINT "FK_2a631a6991cc56b80b248a4eb1c" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "question_submissions" ADD CONSTRAINT "FK_87a57518599eb1f990d05c32418" FOREIGN KEY ("account_id") REFERENCES "accounts"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "question_submissions" ADD CONSTRAINT "FK_31bca5ff51a1966858e4c72c7b5" FOREIGN KEY ("portfolio_id") REFERENCES "portfolios"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "question_conditions" ADD CONSTRAINT "FK_9f3940a64d2acade97e309c06d8" FOREIGN KEY ("question_id") REFERENCES "questions"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "question_conditions" ADD CONSTRAINT "FK_769ae0e74d4efc2d339abc39caf" FOREIGN KEY ("depends_on_question_id") REFERENCES "questions"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "question_answers" ADD CONSTRAINT "FK_bc6a6f2e4906442149892123ec9" FOREIGN KEY ("submission_id") REFERENCES "question_submissions"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "question_answers" ADD CONSTRAINT "FK_941b909bd831f96c46d389ccde4" FOREIGN KEY ("question_id") REFERENCES "questions"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "portfolios" ADD CONSTRAINT "FK_e6b8ce35051669cec29c210689e" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "portfolios" ADD CONSTRAINT "FK_0d98718781e0210f9ebbbd8bb59" FOREIGN KEY ("agent_id") REFERENCES "agents"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "portfolio_details" ADD CONSTRAINT "FK_2faab24be7ca065977129705424" FOREIGN KEY ("portfolio_id") REFERENCES "portfolios"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "portfolio_details" ADD CONSTRAINT "FK_82984ef13fbd6e1348896d340fe" FOREIGN KEY ("instrument_id") REFERENCES "instruments"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "branches" ADD CONSTRAINT "FK_5973f79e64a27c506b07cd84b29" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "branches" ADD CONSTRAINT "FK_56843c200922b25b2614fb6f0f7" FOREIGN KEY ("contact_id") REFERENCES "contacts"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "companies" ADD CONSTRAINT "FK_779b773150527a59b1493af4dfc" FOREIGN KEY ("contact_id") REFERENCES "contacts"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "agents" ADD CONSTRAINT "FK_6e4b6811bd82687e8f74eebc211" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "agents" ADD CONSTRAINT "FK_3aad5a07929e4a9e7ad82430034" FOREIGN KEY ("contact_id") REFERENCES "contacts"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "agents" ADD CONSTRAINT "FK_1f0cebf0508c623ff7d59b5160a" FOREIGN KEY ("parent_id") REFERENCES "agents"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "agents" ADD CONSTRAINT "FK_57ee94c84a8e570e362af59dcea" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "prices" ADD CONSTRAINT "FK_a56b223fd287106079f55fa40c8" FOREIGN KEY ("instrument_id") REFERENCES "instruments"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "import_batch_details" ADD CONSTRAINT "FK_007fc055a9e3c580ae02e216010" FOREIGN KEY ("batch_id") REFERENCES "import_batches"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "sessions" ADD CONSTRAINT "FK_085d540d9f418cfbdc7bd55bb19" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "corporate_actions" ADD CONSTRAINT "FK_c6f298f52f7ec9a22c8533e7de1" FOREIGN KEY ("instrument_id") REFERENCES "instruments"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "account_movements" ADD CONSTRAINT "FK_23cbb97c1985fbaf36647fcd345" FOREIGN KEY ("account_id") REFERENCES "accounts"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "account_movements" ADD CONSTRAINT "FK_ef9e9b7474d7d1e25f1674c2f94" FOREIGN KEY ("agent_id") REFERENCES "agents"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "account_movements" ADD CONSTRAINT "FK_a59e56fd9ee19c73d6a20ae9344" FOREIGN KEY ("instrument_id") REFERENCES "instruments"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "account_movements" ADD CONSTRAINT "FK_3615236f919b321907b140d6f58" FOREIGN KEY ("parent_id") REFERENCES "account_movements"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "account_holdings" ADD CONSTRAINT "FK_daf037a9f3621bdcbec7b35f0e1" FOREIGN KEY ("account_id") REFERENCES "accounts"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "account_holdings" ADD CONSTRAINT "FK_13a9b5d0929526ccee03a47e023" FOREIGN KEY ("instrument_id") REFERENCES "instruments"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "account_balances" ADD CONSTRAINT "FK_8b991d69e7b47a9deb483b91dfa" FOREIGN KEY ("account_id") REFERENCES "accounts"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "role_permission" ADD CONSTRAINT "FK_e3a3ba47b7ca00fd23be4ebd6cf" FOREIGN KEY ("permission_id") REFERENCES "permission"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "clients" ADD CONSTRAINT "FK_ca17658d648df022b3f2fee228a" FOREIGN KEY ("contact_id") REFERENCES "contacts"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "clients" ADD CONSTRAINT "FK_07a7a09b04e7b035c9d90cf4984" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "client_accounts" ADD CONSTRAINT "FK_a3c5e1965d44330eb2146ec774c" FOREIGN KEY ("client_id") REFERENCES "clients"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "client_accounts" ADD CONSTRAINT "FK_e5bc22da9c70a722bdad7abc8d6" FOREIGN KEY ("account_id") REFERENCES "accounts"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "accounts" ADD CONSTRAINT "FK_833be8df0c893d0498b8dd33538" FOREIGN KEY ("agent_id") REFERENCES "agents"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "accounts" ADD CONSTRAINT "FK_db83e5309f991f7e6c7d8c83c00" FOREIGN KEY ("account_group_id") REFERENCES "account_groups"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "accounts" ADD CONSTRAINT "FK_a1acdf33e38eea8b4647450482d" FOREIGN KEY ("contact_id") REFERENCES "contacts"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "account_requests" ADD CONSTRAINT "FK_f9264385c1c148bd1aba1a1664b" FOREIGN KEY ("account_id") REFERENCES "accounts"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "account_requests" ADD CONSTRAINT "FK_b1553fc0e6810f2c059fd2dc416" FOREIGN KEY ("requester_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "account_requests" ADD CONSTRAINT "FK_44ae994331fd9235cddccde54a7" FOREIGN KEY ("approver_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "account_requests" DROP CONSTRAINT "FK_44ae994331fd9235cddccde54a7"`,
    );
    await queryRunner.query(
      `ALTER TABLE "account_requests" DROP CONSTRAINT "FK_b1553fc0e6810f2c059fd2dc416"`,
    );
    await queryRunner.query(
      `ALTER TABLE "account_requests" DROP CONSTRAINT "FK_f9264385c1c148bd1aba1a1664b"`,
    );
    await queryRunner.query(
      `ALTER TABLE "accounts" DROP CONSTRAINT "FK_a1acdf33e38eea8b4647450482d"`,
    );
    await queryRunner.query(
      `ALTER TABLE "accounts" DROP CONSTRAINT "FK_db83e5309f991f7e6c7d8c83c00"`,
    );
    await queryRunner.query(
      `ALTER TABLE "accounts" DROP CONSTRAINT "FK_833be8df0c893d0498b8dd33538"`,
    );
    await queryRunner.query(
      `ALTER TABLE "client_accounts" DROP CONSTRAINT "FK_e5bc22da9c70a722bdad7abc8d6"`,
    );
    await queryRunner.query(
      `ALTER TABLE "client_accounts" DROP CONSTRAINT "FK_a3c5e1965d44330eb2146ec774c"`,
    );
    await queryRunner.query(
      `ALTER TABLE "clients" DROP CONSTRAINT "FK_07a7a09b04e7b035c9d90cf4984"`,
    );
    await queryRunner.query(
      `ALTER TABLE "clients" DROP CONSTRAINT "FK_ca17658d648df022b3f2fee228a"`,
    );
    await queryRunner.query(
      `ALTER TABLE "role_permission" DROP CONSTRAINT "FK_e3a3ba47b7ca00fd23be4ebd6cf"`,
    );
    await queryRunner.query(
      `ALTER TABLE "account_balances" DROP CONSTRAINT "FK_8b991d69e7b47a9deb483b91dfa"`,
    );
    await queryRunner.query(
      `ALTER TABLE "account_holdings" DROP CONSTRAINT "FK_13a9b5d0929526ccee03a47e023"`,
    );
    await queryRunner.query(
      `ALTER TABLE "account_holdings" DROP CONSTRAINT "FK_daf037a9f3621bdcbec7b35f0e1"`,
    );
    await queryRunner.query(
      `ALTER TABLE "account_movements" DROP CONSTRAINT "FK_3615236f919b321907b140d6f58"`,
    );
    await queryRunner.query(
      `ALTER TABLE "account_movements" DROP CONSTRAINT "FK_a59e56fd9ee19c73d6a20ae9344"`,
    );
    await queryRunner.query(
      `ALTER TABLE "account_movements" DROP CONSTRAINT "FK_ef9e9b7474d7d1e25f1674c2f94"`,
    );
    await queryRunner.query(
      `ALTER TABLE "account_movements" DROP CONSTRAINT "FK_23cbb97c1985fbaf36647fcd345"`,
    );
    await queryRunner.query(
      `ALTER TABLE "corporate_actions" DROP CONSTRAINT "FK_c6f298f52f7ec9a22c8533e7de1"`,
    );
    await queryRunner.query(
      `ALTER TABLE "sessions" DROP CONSTRAINT "FK_085d540d9f418cfbdc7bd55bb19"`,
    );
    await queryRunner.query(
      `ALTER TABLE "import_batch_details" DROP CONSTRAINT "FK_007fc055a9e3c580ae02e216010"`,
    );
    await queryRunner.query(
      `ALTER TABLE "prices" DROP CONSTRAINT "FK_a56b223fd287106079f55fa40c8"`,
    );
    await queryRunner.query(
      `ALTER TABLE "agents" DROP CONSTRAINT "FK_57ee94c84a8e570e362af59dcea"`,
    );
    await queryRunner.query(
      `ALTER TABLE "agents" DROP CONSTRAINT "FK_1f0cebf0508c623ff7d59b5160a"`,
    );
    await queryRunner.query(
      `ALTER TABLE "agents" DROP CONSTRAINT "FK_3aad5a07929e4a9e7ad82430034"`,
    );
    await queryRunner.query(
      `ALTER TABLE "agents" DROP CONSTRAINT "FK_6e4b6811bd82687e8f74eebc211"`,
    );
    await queryRunner.query(
      `ALTER TABLE "companies" DROP CONSTRAINT "FK_779b773150527a59b1493af4dfc"`,
    );
    await queryRunner.query(
      `ALTER TABLE "branches" DROP CONSTRAINT "FK_56843c200922b25b2614fb6f0f7"`,
    );
    await queryRunner.query(
      `ALTER TABLE "branches" DROP CONSTRAINT "FK_5973f79e64a27c506b07cd84b29"`,
    );
    await queryRunner.query(
      `ALTER TABLE "portfolio_details" DROP CONSTRAINT "FK_82984ef13fbd6e1348896d340fe"`,
    );
    await queryRunner.query(
      `ALTER TABLE "portfolio_details" DROP CONSTRAINT "FK_2faab24be7ca065977129705424"`,
    );
    await queryRunner.query(
      `ALTER TABLE "portfolios" DROP CONSTRAINT "FK_0d98718781e0210f9ebbbd8bb59"`,
    );
    await queryRunner.query(
      `ALTER TABLE "portfolios" DROP CONSTRAINT "FK_e6b8ce35051669cec29c210689e"`,
    );
    await queryRunner.query(
      `ALTER TABLE "question_answers" DROP CONSTRAINT "FK_941b909bd831f96c46d389ccde4"`,
    );
    await queryRunner.query(
      `ALTER TABLE "question_answers" DROP CONSTRAINT "FK_bc6a6f2e4906442149892123ec9"`,
    );
    await queryRunner.query(
      `ALTER TABLE "question_conditions" DROP CONSTRAINT "FK_769ae0e74d4efc2d339abc39caf"`,
    );
    await queryRunner.query(
      `ALTER TABLE "question_conditions" DROP CONSTRAINT "FK_9f3940a64d2acade97e309c06d8"`,
    );
    await queryRunner.query(
      `ALTER TABLE "question_submissions" DROP CONSTRAINT "FK_31bca5ff51a1966858e4c72c7b5"`,
    );
    await queryRunner.query(
      `ALTER TABLE "question_submissions" DROP CONSTRAINT "FK_87a57518599eb1f990d05c32418"`,
    );
    await queryRunner.query(
      `ALTER TABLE "question_submissions" DROP CONSTRAINT "FK_2a631a6991cc56b80b248a4eb1c"`,
    );
    await queryRunner.query(
      `ALTER TABLE "questions" DROP CONSTRAINT "FK_5f4b1514be0b737b652d3f0bb93"`,
    );
    await queryRunner.query(
      `ALTER TABLE "questions" DROP CONSTRAINT "FK_722a223195079a0c7fdb05faa02"`,
    );
    await queryRunner.query(`DROP INDEX "public"."idx_acc_grp_trade_source"`);
    await queryRunner.query(`DROP TABLE "account_groups"`);
    await queryRunner.query(`DROP INDEX "public"."idx_acc_req_status"`);
    await queryRunner.query(`DROP INDEX "public"."idx_acc_req_request_type"`);
    await queryRunner.query(`DROP INDEX "public"."idx_acc_req_requester"`);
    await queryRunner.query(`DROP INDEX "public"."idx_acc_req_account"`);
    await queryRunner.query(`DROP TABLE "account_requests"`);
    await queryRunner.query(`DROP INDEX "public"."idx_account_status"`);
    await queryRunner.query(`DROP INDEX "public"."idx_account_group"`);
    await queryRunner.query(`DROP INDEX "public"."idx_account_agent"`);
    await queryRunner.query(`DROP TABLE "accounts"`);
    await queryRunner.query(`DROP TYPE "public"."accounts_status_enum"`);
    await queryRunner.query(`DROP INDEX "public"."idx_contact_email"`);
    await queryRunner.query(`DROP TABLE "contacts"`);
    await queryRunner.query(`DROP INDEX "public"."idx_clnt_acc_account"`);
    await queryRunner.query(`DROP INDEX "public"."idx_clnt_acc_client"`);
    await queryRunner.query(`DROP TABLE "client_accounts"`);
    await queryRunner.query(`DROP INDEX "public"."idx_client_status"`);
    await queryRunner.query(`DROP INDEX "public"."idx_client_user"`);
    await queryRunner.query(`DROP INDEX "public"."idx_client_nric"`);
    await queryRunner.query(`DROP TABLE "clients"`);
    await queryRunner.query(`DROP TYPE "public"."clients_status_enum"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_64e5f40bfdde9ea2955ba56910"`,
    );
    await queryRunner.query(`DROP TABLE "role_permission"`);
    await queryRunner.query(`DROP TYPE "public"."role_permission_role_enum"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_a0d4e2293cfdb1bbe8ed456ef5"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_a54f03e458b32ac6811fee6332"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_30e166e8c6359970755c5727a2"`,
    );
    await queryRunner.query(`DROP TABLE "permission"`);
    await queryRunner.query(`DROP INDEX "public"."idx_acc_balance_biz_date"`);
    await queryRunner.query(`DROP INDEX "public"."idx_acc_balance_account"`);
    await queryRunner.query(
      `DROP INDEX "public"."idx_acc_balance_trade_source"`,
    );
    await queryRunner.query(`DROP TABLE "account_balances"`);
    await queryRunner.query(
      `DROP TYPE "public"."account_balances_trade_source_enum"`,
    );
    await queryRunner.query(`DROP INDEX "public"."idx_acc_holding_instrument"`);
    await queryRunner.query(`DROP INDEX "public"."idx_acc_holding_biz_date"`);
    await queryRunner.query(`DROP INDEX "public"."idx_acc_holding_account"`);
    await queryRunner.query(
      `DROP INDEX "public"."idx_acc_holding_trade_source"`,
    );
    await queryRunner.query(`DROP TABLE "account_holdings"`);
    await queryRunner.query(
      `DROP TYPE "public"."account_holdings_trade_source_enum"`,
    );
    await queryRunner.query(`DROP INDEX "public"."idx_acc_movt_status"`);
    await queryRunner.query(`DROP INDEX "public"."idx_acc_movt_trans_code"`);
    await queryRunner.query(`DROP INDEX "public"."idx_acc_movt_instrument"`);
    await queryRunner.query(`DROP INDEX "public"."idx_acc_movt_trans_ref"`);
    await queryRunner.query(`DROP INDEX "public"."idx_acc_movt_biz_date"`);
    await queryRunner.query(`DROP INDEX "public"."idx_acc_movt_account"`);
    await queryRunner.query(`DROP INDEX "public"."idx_acc_movt_trade_source"`);
    await queryRunner.query(`DROP TABLE "account_movements"`);
    await queryRunner.query(
      `DROP TYPE "public"."account_movements_trans_status_enum"`,
    );
    await queryRunner.query(
      `DROP TYPE "public"."account_movements_trade_source_enum"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."idx_corporate_action_instrument_date"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."idx_corporate_action_processed"`,
    );
    await queryRunner.query(`DROP INDEX "public"."idx_corporate_action_type"`);
    await queryRunner.query(`DROP TABLE "corporate_actions"`);
    await queryRunner.query(`DROP TYPE "public"."corporate_actions_type_enum"`);
    await queryRunner.query(`DROP INDEX "public"."idx_curr_rate_date"`);
    await queryRunner.query(`DROP INDEX "public"."idx_curr_rate_to"`);
    await queryRunner.query(`DROP INDEX "public"."idx_curr_rate_from"`);
    await queryRunner.query(`DROP INDEX "public"."idx_curr_rate_trade_source"`);
    await queryRunner.query(`DROP TABLE "currency_rates"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_085d540d9f418cfbdc7bd55bb1"`,
    );
    await queryRunner.query(`DROP TABLE "sessions"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_af99afb7cf88ce20aff6977e68"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_5372672fbfd1677205e0ce3ece"`,
    );
    await queryRunner.query(`DROP TABLE "users"`);
    await queryRunner.query(`DROP TYPE "public"."users_role_enum"`);
    await queryRunner.query(`DROP INDEX "public"."idx_imp_bal_status"`);
    await queryRunner.query(`DROP INDEX "public"."idx_imp_bal_acc"`);
    await queryRunner.query(`DROP INDEX "public"."idx_imp_bal_trd_src"`);
    await queryRunner.query(`DROP TABLE "imp_acc_balances"`);
    await queryRunner.query(`DROP INDEX "public"."idx_imp_hld_status"`);
    await queryRunner.query(`DROP INDEX "public"."idx_imp_hld_inst"`);
    await queryRunner.query(`DROP INDEX "public"."idx_imp_hld_acc"`);
    await queryRunner.query(`DROP INDEX "public"."idx_imp_hld_trd_src"`);
    await queryRunner.query(`DROP TABLE "imp_acc_holdings"`);
    await queryRunner.query(`DROP INDEX "public"."idx_imp_movt_status"`);
    await queryRunner.query(`DROP INDEX "public"."idx_imp_movt_trans_status"`);
    await queryRunner.query(`DROP INDEX "public"."idx_imp_movt_acc"`);
    await queryRunner.query(`DROP INDEX "public"."idx_imp_movt_trd_src"`);
    await queryRunner.query(`DROP TABLE "imp_acc_movements"`);
    await queryRunner.query(`DROP INDEX "public"."idx_imp_stl_status"`);
    await queryRunner.query(`DROP INDEX "public"."idx_imp_stl_acc"`);
    await queryRunner.query(`DROP INDEX "public"."idx_imp_stl_trd_src"`);
    await queryRunner.query(`DROP TABLE "imp_acc_settlements"`);
    await queryRunner.query(`DROP INDEX "public"."idx_imp_acc_status"`);
    await queryRunner.query(`DROP INDEX "public"."idx_imp_acc_ref"`);
    await queryRunner.query(`DROP INDEX "public"."idx_imp_acc_trd_src"`);
    await queryRunner.query(`DROP TABLE "imp_accounts"`);
    await queryRunner.query(`DROP INDEX "public"."idx_imp_agt_status"`);
    await queryRunner.query(`DROP INDEX "public"."idx_imp_agt_ref"`);
    await queryRunner.query(`DROP INDEX "public"."idx_imp_agt_trd_src"`);
    await queryRunner.query(`DROP TABLE "imp_agents"`);
    await queryRunner.query(`DROP INDEX "public"."idx_imp_clnt_status"`);
    await queryRunner.query(`DROP INDEX "public"."idx_imp_clnt_acc"`);
    await queryRunner.query(`DROP INDEX "public"."idx_imp_clnt_trd_src"`);
    await queryRunner.query(`DROP TABLE "imp_clients"`);
    await queryRunner.query(`DROP INDEX "public"."idx_imp_exr_status"`);
    await queryRunner.query(`DROP INDEX "public"."idx_imp_exr_curr"`);
    await queryRunner.query(`DROP INDEX "public"."idx_imp_exr_trd_src"`);
    await queryRunner.query(`DROP TABLE "imp_exch_rates"`);
    await queryRunner.query(`DROP INDEX "public"."idx_imp_inst_status"`);
    await queryRunner.query(`DROP INDEX "public"."idx_imp_inst_ref"`);
    await queryRunner.query(`DROP INDEX "public"."idx_imp_inst_trd_src"`);
    await queryRunner.query(`DROP TABLE "imp_instruments"`);
    await queryRunner.query(`DROP INDEX "public"."idx_imp_detail_status"`);
    await queryRunner.query(`DROP INDEX "public"."idx_imp_detail_batch"`);
    await queryRunner.query(`DROP TABLE "import_batch_details"`);
    await queryRunner.query(`DROP INDEX "public"."idx_imp_batch_status"`);
    await queryRunner.query(`DROP INDEX "public"."idx_imp_batch_type"`);
    await queryRunner.query(`DROP TABLE "import_batches"`);
    await queryRunner.query(`DROP TABLE "currencies"`);
    await queryRunner.query(`DROP INDEX "public"."idx_instrument_status"`);
    await queryRunner.query(`DROP INDEX "public"."idx_instrument_isin"`);
    await queryRunner.query(`DROP INDEX "public"."idx_instrument_currency"`);
    await queryRunner.query(`DROP INDEX "public"."idx_instrument_market"`);
    await queryRunner.query(`DROP INDEX "public"."idx_instrument_asset_class"`);
    await queryRunner.query(`DROP INDEX "public"."idx_instrument_ticker"`);
    await queryRunner.query(`DROP TABLE "instruments"`);
    await queryRunner.query(`DROP TYPE "public"."instruments_status_enum"`);
    await queryRunner.query(`DROP TYPE "public"."instruments_risk_level_enum"`);
    await queryRunner.query(
      `DROP TYPE "public"."instruments_product_type_enum"`,
    );
    await queryRunner.query(`DROP TYPE "public"."instruments_market_enum"`);
    await queryRunner.query(
      `DROP TYPE "public"."instruments_asset_class_enum"`,
    );
    await queryRunner.query(`DROP INDEX "public"."idx_price_trade_date"`);
    await queryRunner.query(`DROP INDEX "public"."idx_price_instrument"`);
    await queryRunner.query(`DROP TABLE "prices"`);
    await queryRunner.query(`DROP TYPE "public"."prices_source_enum"`);
    await queryRunner.query(`DROP INDEX "public"."idx_agent_trade_source"`);
    await queryRunner.query(`DROP INDEX "public"."idx_agent_branch"`);
    await queryRunner.query(`DROP TABLE "agents"`);
    await queryRunner.query(`DROP TYPE "public"."agents_trade_source_enum"`);
    await queryRunner.query(`DROP TABLE "companies"`);
    await queryRunner.query(`DROP INDEX "public"."idx_branch_company"`);
    await queryRunner.query(`DROP TABLE "branches"`);
    await queryRunner.query(
      `DROP INDEX "public"."idx_model_portfolio_dtl_asset_class"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."idx_model_portfolio_dtl_portfolio"`,
    );
    await queryRunner.query(`DROP TABLE "portfolio_details"`);
    await queryRunner.query(`DROP INDEX "public"."idx_portfolio_risk"`);
    await queryRunner.query(`DROP INDEX "public"."idx_portfolio_company"`);
    await queryRunner.query(`DROP TABLE "portfolios"`);
    await queryRunner.query(`DROP TYPE "public"."portfolios_risk_level_enum"`);
    await queryRunner.query(`DROP TABLE "question_answers"`);
    await queryRunner.query(`DROP TABLE "question_conditions"`);
    await queryRunner.query(`DROP INDEX "public"."idx_ques_sub_account"`);
    await queryRunner.query(`DROP INDEX "public"."idx_ques_sub_user"`);
    await queryRunner.query(`DROP TABLE "question_submissions"`);
    await queryRunner.query(`DROP INDEX "public"."idx_question_page"`);
    await queryRunner.query(`DROP INDEX "public"."idx_question_parent"`);
    await queryRunner.query(`DROP INDEX "public"."idx_question_company"`);
    await queryRunner.query(`DROP TABLE "questions"`);
    await queryRunner.query(`DROP TABLE "countries"`);
    await queryRunner.query(`DROP INDEX "public"."idx_audit_log_created_at"`);
    await queryRunner.query(`DROP INDEX "public"."idx_audit_log_created_by"`);
    await queryRunner.query(`DROP INDEX "public"."idx_audit_log_action"`);
    await queryRunner.query(`DROP INDEX "public"."idx_audit_log_object"`);
    await queryRunner.query(`DROP INDEX "public"."idx_audit_log_code"`);
    await queryRunner.query(`DROP TABLE "audit_logs"`);
    await queryRunner.query(`DROP INDEX "public"."idx_field_property_type"`);
    await queryRunner.query(`DROP TABLE "field_properties"`);
    await queryRunner.query(`DROP INDEX "public"."idx_sys_param_code"`);
    await queryRunner.query(`DROP INDEX "public"."idx_sys_param_type"`);
    await queryRunner.query(`DROP TABLE "system_parameters"`);
    await queryRunner.query(`DROP INDEX "public"."idx_profile_num_type"`);
    await queryRunner.query(`DROP TABLE "profile_numbers"`);
  }
}
