// ============================================================================
// SHARED INFRASTRUCTURE PORTS
// ============================================================================
export const ID_GENERATOR = Symbol('ID_GENERATOR');
export const FILE_STORAGE_PORT = Symbol('FILE_STORAGE_PORT');

// ============================================================================
// IDENTITY PORTS
// ============================================================================
export const USER_REPOSITORY = Symbol('USER_REPOSITORY');
export const SESSION_REPOSITORY = Symbol('SESSION_REPOSITORY');
export const TOKEN_SERVICE = Symbol('TOKEN_SERVICE');
export const PASSWORD_HASHER = Symbol('PASSWORD_HASHER');

// ============================================================================
// SYSTEM PORTS
// ============================================================================
export const FIELD_PROPERTY_REPOSITORY = Symbol('FIELD_PROPERTY_REPOSITORY');
export const SYSTEM_PARAMETER_REPOSITORY = Symbol(
  'SYSTEM_PARAMETER_REPOSITORY',
);

// ============================================================================
// ORGANIZATION PORTS
// ============================================================================
export const COMPANY_REPOSITORY = Symbol('COMPANY_REPOSITORY');
export const BRANCH_REPOSITORY = Symbol('BRANCH_REPOSITORY');
export const AGENT_REPOSITORY = Symbol('AGENT_REPOSITORY');
export const TR_CODE_REPOSITORY = Symbol('TR_CODE_REPOSITORY');
export const TR_CODE_ACCOUNT_REPOSITORY = Symbol('TR_CODE_ACCOUNT_REPOSITORY');

// ============================================================================
// ACCOUNT PORTS
// ============================================================================
export const ACCOUNT_REPOSITORY = Symbol('ACCOUNT_REPOSITORY');
export const CLIENT_REPOSITORY = Symbol('CLIENT_REPOSITORY');

// ============================================================================
// INSTRUMENT PORTS
// ============================================================================
export const INSTRUMENT_REPOSITORY = Symbol('INSTRUMENT_REPOSITORY');
export const PRICE_REPOSITORY = Symbol('PRICE_REPOSITORY');
export const CURRENCY_RATE_REPOSITORY = Symbol('CURRENCY_RATE_REPOSITORY');

// ============================================================================
// QUESTIONNAIRE PORTS
// ============================================================================
export const QUESTION_REPOSITORY = Symbol('QUESTION_REPOSITORY');
export const SUBMISSION_REPOSITORY = Symbol('SUBMISSION_REPOSITORY');
export const QUESTION_ANSWER_REPOSITORY = Symbol('QUESTION_ANSWER_REPOSITORY');
export const QUESTION_CONDITION_REPOSITORY = Symbol(
  'QUESTION_CONDITION_REPOSITORY',
);

// ============================================================================
// WITHDRAW REQUEST PORTS
// ============================================================================
export const WITHDRAW_REQUEST_REPOSITORY = Symbol(
  'WITHDRAW_REQUEST_REPOSITORY',
);
export const WITHDRAW_NOTIFICATION_PORT = Symbol('WITHDRAW_NOTIFICATION_PORT');

// ============================================================================
// PORTFOLIO REQUEST PORTS
// ============================================================================
export const PORTFOLIO_REQUEST_REPOSITORY = Symbol(
  'PORTFOLIO_REQUEST_REPOSITORY',
);
export const PORTFOLIO_REPOSITORY = Symbol('PORTFOLIO_REPOSITORY');
export const GOAL_REPOSITORY = Symbol('GOAL_REPOSITORY');
export const PORTFOLIO_DETAIL_REPOSITORY = Symbol(
  'PORTFOLIO_DETAIL_REPOSITORY',
);
export const PORTFOLIO_REQUEST_NOTIFICATION = Symbol(
  'PORTFOLIO_REQUEST_NOTIFICATION',
);

// ============================================================================
// HOLDINGS PORTS
// ============================================================================
export const ACCOUNT_HOLDING_REPOSITORY = Symbol('ACCOUNT_HOLDING_REPOSITORY');
export const ACCOUNT_MOVEMENT_REPOSITORY = Symbol(
  'ACCOUNT_MOVEMENT_REPOSITORY',
);
export const ACCOUNT_BALANCE_REPOSITORY = Symbol('ACCOUNT_BALANCE_REPOSITORY');

// ============================================================================
// AUTHORIZATION (RBAC) PORTS
// ============================================================================
export const ROLE_REPOSITORY = Symbol('ROLE_REPOSITORY');

// ============================================================================
// FUNDING REQUEST PORTS
// ============================================================================
export const FUNDING_REQUEST_REPOSITORY = Symbol('FUNDING_REQUEST_REPOSITORY');
export const FUNDING_NOTIFICATION_PORT = Symbol('FUNDING_NOTIFICATION_PORT');

// ============================================================================
// PORTFOLIO TEMPLATE PORTS
// ============================================================================
export const PORTFOLIO_TEMPLATE_REPOSITORY = Symbol(
  'PORTFOLIO_TEMPLATE_REPOSITORY',
);

// ============================================================================
// FILE STORAGE PORTS
// ============================================================================
export const FILE_ATTACHMENT_REPOSITORY = Symbol('FILE_ATTACHMENT_REPOSITORY');

// ============================================================================
// REFERENCE DATA PORTS
// ============================================================================
export const PUBLIC_HOLIDAY_REPOSITORY = Symbol('PUBLIC_HOLIDAY_REPOSITORY');

// ============================================================================
// FNZ INTEGRATION PORTS
// ============================================================================
export const FNZ_ORDER_PORT = Symbol('FNZ_ORDER_PORT');

// ============================================================================
// USER SYNC PORTS (SUS8 + Keycloak)
// ============================================================================
export const SUS8_DATA_PORT = Symbol('SUS8_DATA_PORT');
export const KEYCLOAK_ADMIN_PORT = Symbol('KEYCLOAK_ADMIN_PORT');
export const ONBOARDING_API_PORT = Symbol('ONBOARDING_API_PORT');
