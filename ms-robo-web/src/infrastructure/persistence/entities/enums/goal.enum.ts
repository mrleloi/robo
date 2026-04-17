/**
 * Enums for Goal entity.
 * Used in investment goal setup within questionnaire submission.
 */

/**
 * Investment purpose - why the user is investing.
 * Aligns with SRS FR-2.1 Goal Setup Form.
 */
export enum InvestmentPurpose {
  EDUCATION = 'education',
  RETIREMENT = 'retirement',
  RETIREMENT_INCOME = 'retirement_income',
  BUILD_WEALTH = 'build_wealth',
}

/**
 * Goal withdrawal method - how the user plans to withdraw goal funds at target date.
 * Different from WithdrawalMethod in account-request.enum (which is for fund withdrawal methods).
 * Aligns with SRS FR-2.2 Withdrawal Options.
 */
export enum GoalWithdrawalMethod {
  LUMP_SUM = 'lump_sum',
  PERIOD = 'period',
}
