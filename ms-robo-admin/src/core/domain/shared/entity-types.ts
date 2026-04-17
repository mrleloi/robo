/**
 * Entity type identifiers for ID generation.
 * Used as keys in the profile_numbers table.
 * Keeps domain layer aware of entity types without infrastructure concerns.
 */
export const EntityTypes = {
  // Identity
  USER: 'User',
  SESSION: 'Session',

  // Authorization
  ROLE: 'Role',
  ROLE_PERMISSION: 'RolePermission',

  // Organization
  COMPANY: 'Company',
  BRANCH: 'Branch',
  AGENT: 'Agent',
  CONTACT: 'Contact',
  TR_CODE: 'TrCode',
  TR_CODE_ACCOUNT: 'TrCodeAccount',
  TR_CODE_CLIENT: 'TrCodeClient',

  // Account
  ACCOUNT: 'Account',
  ACCOUNT_GROUP: 'AccountGroup',
  CLIENT: 'Client',
  CLIENT_ACCOUNT: 'ClientAccount',
  ACCOUNT_REQUEST: 'AccountRequest',

  // Portfolio
  PORTFOLIO: 'Portfolio',
  PORTFOLIO_DETAIL: 'PortfolioDetail',
  GOAL: 'Goal',

  // Questionnaire
  QUESTION: 'Question',
  QUESTION_SUBMISSION: 'QuestionSubmission',
  QUESTION_ANSWER: 'QuestionAnswer',
  QUESTION_CONDITION: 'QuestionCondition',

  // Instrument
  INSTRUMENT: 'Instrument',
  PRICE: 'Price',

  // Holdings
  ACCOUNT_HOLDING: 'AccountHolding',
  ACCOUNT_BALANCE: 'AccountBalance',
  ACCOUNT_MOVEMENT: 'AccountMovement',
  CURRENCY_RATE: 'CurrencyRate',
  CORPORATE_ACTION: 'CorporateAction',
} as const;

export type EntityType = (typeof EntityTypes)[keyof typeof EntityTypes];

/**
 * Entity prefix configuration mapping.
 * Maps entity type to its prefix for readable ID generation.
 */
export const EntityPrefixes: Record<EntityType, string> = {
  // Identity
  [EntityTypes.USER]: 'USR',
  [EntityTypes.SESSION]: 'SES',

  // Authorization
  [EntityTypes.ROLE]: 'ROLE',
  [EntityTypes.ROLE_PERMISSION]: 'RLP',

  // Organization
  [EntityTypes.COMPANY]: 'COM',
  [EntityTypes.BRANCH]: 'BRN',
  [EntityTypes.AGENT]: 'AGT',
  [EntityTypes.CONTACT]: 'CNT',
  [EntityTypes.TR_CODE]: 'TRC',
  [EntityTypes.TR_CODE_ACCOUNT]: 'TCA',
  [EntityTypes.TR_CODE_CLIENT]: 'TCL',

  // Account
  [EntityTypes.ACCOUNT]: 'ACC',
  [EntityTypes.ACCOUNT_GROUP]: 'AGR',
  [EntityTypes.CLIENT]: 'CLI',
  [EntityTypes.CLIENT_ACCOUNT]: 'CAC',
  [EntityTypes.ACCOUNT_REQUEST]: 'REQ',

  // Portfolio
  [EntityTypes.PORTFOLIO]: 'PTF',
  [EntityTypes.PORTFOLIO_DETAIL]: 'PTD',
  [EntityTypes.GOAL]: 'GOL',

  // Questionnaire
  [EntityTypes.QUESTION]: 'QST',
  [EntityTypes.QUESTION_SUBMISSION]: 'SUB',
  [EntityTypes.QUESTION_ANSWER]: 'ANS',
  [EntityTypes.QUESTION_CONDITION]: 'QCD',

  // Instrument
  [EntityTypes.INSTRUMENT]: 'INS',
  [EntityTypes.PRICE]: 'PRC',

  // Holdings
  [EntityTypes.ACCOUNT_HOLDING]: 'HLD',
  [EntityTypes.ACCOUNT_BALANCE]: 'BAL',
  [EntityTypes.ACCOUNT_MOVEMENT]: 'MOV',
  [EntityTypes.CURRENCY_RATE]: 'CRT',
  [EntityTypes.CORPORATE_ACTION]: 'CAT',
};
