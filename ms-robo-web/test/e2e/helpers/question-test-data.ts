/**
 * Question test data for E2E tests
 * This is a copy of the seed data from robo-admin-api for client API testing
 */

interface AnswerOption {
  label: string;
  value: string;
  score: number;
}

export interface QuestionSeedData {
  name: string;
  displayName: string;
  description: string | null;
  page: string;
  sequence: number;
  questionNum: string | null;
  questionDetail: string;
  answerType: 'SINGLE' | 'MULTI' | 'TEXT' | 'NUMBER' | 'DATE' | 'BOOLEAN';
  answerOptions: AnswerOption[] | null;
  parentName?: string;
  isConfirmation?: boolean;
}

/**
 * Main CIP Questionnaire Questions (Scored)
 */
export const cipQuestionSeedData: QuestionSeedData[] = [
  {
    name: 'Investment Objectives',
    displayName: 'Investment Objectives',
    description:
      'Which of the following do you think best describes your investment objectives?',
    page: 'PROFILE',
    sequence: 1,
    questionNum: '1',
    questionDetail:
      'Which of the following do you think best describes your investment objectives?',
    answerType: 'SINGLE',
    answerOptions: [
      { label: 'A', value: 'capital_growth', score: 1 },
      { label: 'B', value: 'balanced', score: 3 },
      { label: 'C', value: 'income_priority', score: 5 },
    ],
  },
  {
    name: 'Capital Growth Focus',
    displayName: 'Capital Growth Focus',
    description: null,
    page: 'PROFILE',
    sequence: 2,
    questionNum: null,
    questionDetail:
      'Your primary focus is on capital growth. You are prepared to accept a high level of short term volatility and possible capital losses in order to generate potentially higher levels of capital growth over the long term.',
    answerType: 'TEXT',
    answerOptions: null,
    parentName: 'Investment Objectives',
  },
  {
    name: 'Balanced Approach',
    displayName: 'Balanced Approach',
    description: null,
    page: 'PROFILE',
    sequence: 3,
    questionNum: null,
    questionDetail:
      'You require your investments to be a balance between capital growth and income generating assets.',
    answerType: 'TEXT',
    answerOptions: null,
    parentName: 'Investment Objectives',
  },
  {
    name: 'Income Priority',
    displayName: 'Income Priority',
    description: null,
    page: 'PROFILE',
    sequence: 4,
    questionNum: null,
    questionDetail:
      'Generating a regular income stream is a priority over capital growth.',
    answerType: 'TEXT',
    answerOptions: null,
    parentName: 'Investment Objectives',
  },
  {
    name: 'Risk Capital Percentage',
    displayName: 'Risk Capital Percentage',
    description:
      'What percentage of your risk capital will be put at risk using our services?',
    page: 'PROFILE',
    sequence: 5,
    questionNum: '2',
    questionDetail:
      'What percentage of your risk capital will be put at risk using our services?',
    answerType: 'SINGLE',
    answerOptions: [
      { label: 'A', value: 'greater_70', score: 1 },
      { label: 'B', value: '35_to_70', score: 3 },
      { label: 'C', value: 'less_35', score: 5 },
    ],
  },
  {
    name: 'Investment Time Horizon',
    displayName: 'Investment Time Horizon',
    description:
      'Once investments have been placed, how long would it be before you would need to access your capital?',
    page: 'PROFILE',
    sequence: 6,
    questionNum: '3',
    questionDetail:
      'Once investments have been placed, how long would it be before you would need to access your capital?',
    answerType: 'SINGLE',
    answerOptions: [
      { label: 'A', value: 'longer_2_years', score: 1 },
      { label: 'B', value: '6_months_to_2_years', score: 3 },
      { label: 'C', value: 'less_6_months', score: 5 },
    ],
  },
  {
    name: 'Inflation Risk Tolerance',
    displayName: 'Inflation Risk Tolerance',
    description:
      'Inflation can reduce your spending power. How much risk are you prepared to take to counteract the effects of inflation?',
    page: 'PROFILE',
    sequence: 7,
    questionNum: '4',
    questionDetail:
      'Inflation can reduce your spending power. How much risk are you prepared to take to counteract the effects of inflation?',
    answerType: 'SINGLE',
    answerOptions: [
      { label: 'A', value: 'comfortable_losses', score: 1 },
      { label: 'B', value: 'moderate_risk', score: 5 },
      { label: 'C', value: 'limited_risk', score: 10 },
    ],
  },
  {
    name: 'Emergency Fund',
    displayName: 'Emergency Fund',
    description:
      'How much money have you set aside (outside of your pension / Central Provident Fund savings) to handle emergencies?',
    page: 'PROFILE',
    sequence: 8,
    questionNum: '5',
    questionDetail: 'How much money have you set aside to handle emergencies?',
    answerType: 'SINGLE',
    answerOptions: [
      { label: 'A', value: 'more_6_months', score: 1 },
      { label: 'B', value: '1_to_6_months', score: 3 },
      { label: 'C', value: 'less_1_month', score: 5 },
    ],
  },
  {
    name: 'Asset Mix Choice',
    displayName: 'Asset Mix Choice',
    description:
      'You possess $100,000 and wish to invest the funds for the future. Which of the asset mixes would you choose to invest in?',
    page: 'PROFILE',
    sequence: 9,
    questionNum: '6',
    questionDetail:
      'You possess $100,000 and wish to invest the funds for the future. Which of the asset mixes would you choose?',
    answerType: 'SINGLE',
    answerOptions: [
      { label: 'A', value: '80_20_aggressive', score: 1 },
      { label: 'B', value: '50_50_balanced', score: 3 },
      { label: 'C', value: '20_80_conservative', score: 5 },
    ],
  },
  {
    name: 'Expected Return',
    displayName: 'Expected Return',
    description:
      'Over the longer term, what return do you reasonably expect to achieve from your investment portfolio?',
    page: 'PROFILE',
    sequence: 10,
    questionNum: '7',
    questionDetail:
      'Over the longer term, what return do you reasonably expect to achieve from your investment portfolio?',
    answerType: 'SINGLE',
    answerOptions: [
      { label: 'A', value: 'more_9_percent', score: 1 },
      { label: 'B', value: '3_to_9_percent', score: 3 },
      { label: 'C', value: 'less_3_percent', score: 5 },
    ],
  },
  {
    name: 'Volatility Tolerance',
    displayName: 'Volatility Tolerance',
    description:
      'Most investments can fluctuate both up and down. How much could your investment fall in value over a 12 month period before you begin to feel concerned?',
    page: 'PROFILE',
    sequence: 11,
    questionNum: '8',
    questionDetail:
      'How much could your investment fall in value over a 12 month period before you begin to feel concerned and anxious?',
    answerType: 'SINGLE',
    answerOptions: [
      { label: 'A', value: 'more_25_percent', score: 1 },
      { label: 'B', value: 'up_to_25_percent', score: 5 },
      { label: 'C', value: 'up_to_5_percent', score: 10 },
    ],
  },
  {
    name: 'Reaction to Loss',
    displayName: 'Reaction to Loss',
    description:
      'What would your reaction be if six months after placing your investment you discover that your portfolio had decreased in value by 20%?',
    page: 'PROFILE',
    sequence: 12,
    questionNum: '9',
    questionDetail:
      'What would your reaction be if your portfolio decreased in value by 20%?',
    answerType: 'SINGLE',
    answerOptions: [
      { label: 'A', value: 'invest_more', score: 1 },
      { label: 'B', value: 'calculated_risk', score: 3 },
      { label: 'C', value: 'cut_losses', score: 5 },
    ],
  },
  {
    name: 'Capital Preservation Concern',
    displayName: 'Capital Preservation Concern',
    description:
      'To what extent are you concerned about preservation of your capital?',
    page: 'PROFILE',
    sequence: 13,
    questionNum: '10',
    questionDetail:
      'To what extent are you concerned about preservation of your capital?',
    answerType: 'SINGLE',
    answerOptions: [
      { label: 'A', value: 'high_risk_acceptable', score: 1 },
      { label: 'B', value: 'moderate_risk_acceptable', score: 5 },
      { label: 'C', value: 'minimal_risk_acceptable', score: 10 },
    ],
  },
  {
    name: 'Income Requirements',
    displayName: 'Income Requirements',
    description:
      'What are your current income requirements from your investments?',
    page: 'PROFILE',
    sequence: 14,
    questionNum: '11',
    questionDetail:
      'What are your current income requirements from your investments?',
    answerType: 'SINGLE',
    answerOptions: [
      { label: 'A', value: 'small_income_capital_growth', score: 1 },
      { label: 'B', value: 'equal_income_growth', score: 3 },
      { label: 'C', value: 'substantial_fixed_income', score: 5 },
    ],
  },
];

/**
 * Confirmation Questions
 */
export const cipConfirmationQuestionSeedData: QuestionSeedData[] = [
  {
    name: 'Asset Dependency Confirmation',
    displayName: 'Asset Dependency',
    description:
      'IMPORTANT: If your answer is yes, you will automatically be regarded as a "Conservative" Investor.',
    page: 'CONFIRMATION',
    sequence: 1,
    questionNum: 'Q1',
    questionDetail:
      'Are you wholly dependent on the assets/cash that you will be using for investments to meet any current or anticipated payment requirements?',
    answerType: 'BOOLEAN',
    answerOptions: [
      { label: 'Yes', value: 'yes', score: 0 },
      { label: 'No', value: 'no', score: 0 },
    ],
    isConfirmation: true,
  },
  {
    name: 'Capital Protection Confirmation',
    displayName: 'Capital Protection',
    description: null,
    page: 'CONFIRMATION',
    sequence: 2,
    questionNum: 'Q2',
    questionDetail:
      'Is your primary investment concern to protect your investment capital, and you are unable to accept ANY loss in value?',
    answerType: 'BOOLEAN',
    answerOptions: [
      { label: 'Yes', value: 'yes', score: 0 },
      { label: 'No', value: 'no', score: 0 },
    ],
    isConfirmation: true,
  },
];
