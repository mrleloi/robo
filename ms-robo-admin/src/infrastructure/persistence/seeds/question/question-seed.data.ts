import { AnswerOption } from '@persistence/entities';

/**
 * CIP (Client Investment Profile) Questionnaire Seed Data
 * Based on: CIP form Digital 202511 Questions only.doc
 * Version: 03 Dec 2018
 *
 * Scoring System:
 * - 30 points or less: Aggressive
 * - 31-47 points: Balanced
 * - 48 points or more: Conservative
 */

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
  parentName?: string; // Reference to parent question name
  isConfirmation?: boolean; // Confirmation questions that override scoring
}

/**
 * Main CIP Questionnaire Questions (Scored)
 */
export const cipQuestionSeedData: QuestionSeedData[] = [
  // Question 1: Investment Objectives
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
      {
        label: 'A',
        value: 'capital_growth',
        displayValue: 'Capital growth is my primary focus',
        score: 1,
      },
      {
        label: 'B',
        value: 'balanced',
        displayValue: 'A balance between capital growth and income',
        score: 3,
      },
      {
        label: 'C',
        value: 'income_priority',
        displayValue: 'Income is a priority over capital growth',
        score: 5,
      },
    ],
  },

  // Question 1A: Capital Growth (detail)
  {
    name: 'Capital Growth Focus',
    displayName: 'Capital Growth Focus',
    description: null,
    page: 'PROFILE',
    sequence: 2,
    questionNum: null,
    questionDetail:
      'Your primary focus is on capital growth. You are prepared to accept a high level of short term volatility and possible capital losses in order to generate potentially higher levels of capital growth over the long term. You are well placed to recover from unforeseen market downturns either because you have time on your side or access to capital reserves.',
    answerType: 'TEXT',
    answerOptions: null,
    parentName: 'Investment Objectives',
  },

  // Question 1B: Balanced (detail)
  {
    name: 'Balanced Approach',
    displayName: 'Balanced Approach',
    description: null,
    page: 'PROFILE',
    sequence: 3,
    questionNum: null,
    questionDetail:
      'You require your investments to be a balance between capital growth and income generating assets. Calculated risks will be acceptable as you are prepared to accept short term levels of volatility in order to outperform inflation.',
    answerType: 'TEXT',
    answerOptions: null,
    parentName: 'Investment Objectives',
  },

  // Question 1C: Income Priority (detail)
  {
    name: 'Income Priority',
    displayName: 'Income Priority',
    description: null,
    page: 'PROFILE',
    sequence: 4,
    questionNum: null,
    questionDetail:
      'Generating a regular income stream is a priority over capital growth. As a result, you are prepared to sacrifice higher returns in favour of preservation of capital.',
    answerType: 'TEXT',
    answerOptions: null,
    parentName: 'Investment Objectives',
  },

  // Question 2: Risk Capital Percentage
  {
    name: 'Risk Capital Percentage',
    displayName: 'Risk Capital Percentage',
    description:
      "What percentage of your risk capital will be put at risk using our services? (NB: Risk capital means funds and assets which if lost would not materially change your lifestyle or your family's lifestyle)",
    page: 'PROFILE',
    sequence: 5,
    questionNum: '2',
    questionDetail:
      'What percentage of your risk capital will be put at risk using our services?',
    answerType: 'SINGLE',
    answerOptions: [
      {
        label: 'A',
        value: 'greater_70',
        displayValue: 'Greater than 70%',
        score: 1,
      },
      {
        label: 'B',
        value: '35_to_70',
        displayValue: '35% to 70%',
        score: 3,
      },
      {
        label: 'C',
        value: 'less_35',
        displayValue: 'Less than 35%',
        score: 5,
      },
    ],
  },

  // Question 3: Investment Time Horizon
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
      {
        label: 'A',
        value: 'longer_2_years',
        displayValue: 'Longer than 2 years',
        score: 1,
      },
      {
        label: 'B',
        value: '6_months_to_2_years',
        displayValue: '6 months to 2 years',
        score: 3,
      },
      {
        label: 'C',
        value: 'less_6_months',
        displayValue: 'Less than 6 months',
        score: 5,
      },
    ],
  },

  // Question 4: Inflation Risk Tolerance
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
      {
        label: 'A',
        value: 'comfortable_losses',
        displayValue:
          'I am comfortable with potential short-term losses for higher long-term gains',
        score: 1,
      },
      {
        label: 'B',
        value: 'moderate_risk',
        displayValue:
          'I will take moderate risk to try to outperform inflation',
        score: 5,
      },
      {
        label: 'C',
        value: 'limited_risk',
        displayValue:
          'I want to take limited risk, even if returns only match inflation',
        score: 10,
      },
    ],
  },

  // Question 5: Emergency Fund
  {
    name: 'Emergency Fund',
    displayName: 'Emergency Fund',
    description:
      'How much money have you set aside (outside of your pension / Central Provident Fund savings) to handle emergencies?',
    page: 'PROFILE',
    sequence: 8,
    questionNum: '5',
    questionDetail:
      'How much money have you set aside (outside of your pension / Central Provident Fund savings) to handle emergencies?',
    answerType: 'SINGLE',
    answerOptions: [
      {
        label: 'A',
        value: 'more_6_months',
        displayValue: "More than 6 months' worth of expenses",
        score: 1,
      },
      {
        label: 'B',
        value: '1_to_6_months',
        displayValue: "1 to 6 months' worth of expenses",
        score: 3,
      },
      {
        label: 'C',
        value: 'less_1_month',
        displayValue: "Less than 1 month's worth of expenses",
        score: 5,
      },
    ],
  },

  // Question 6: Asset Mix Choice
  {
    name: 'Asset Mix Choice',
    displayName: 'Asset Mix Choice',
    description:
      'You possess $100,000 and wish to invest the funds for the future. Which of the asset mixes would you choose to invest in? Investment A has a potential return of 30% but the possibility of losing up to 40% in any year. Investment B has an average return of 3% with the possibility of losing up to 5% in any year.',
    page: 'PROFILE',
    sequence: 9,
    questionNum: '6',
    questionDetail:
      'You possess $100,000 and wish to invest the funds for the future. Which of the asset mixes would you choose to invest in?',
    answerType: 'SINGLE',
    answerOptions: [
      {
        label: 'A',
        value: '80_20_aggressive',
        displayValue: '80% Investment A / 20% Investment B (Aggressive)',
        score: 1,
      },
      {
        label: 'B',
        value: '50_50_balanced',
        displayValue: '50% Investment A / 50% Investment B (Balanced)',
        score: 3,
      },
      {
        label: 'C',
        value: '20_80_conservative',
        displayValue: '20% Investment A / 80% Investment B (Conservative)',
        score: 5,
      },
    ],
  },

  // Question 7: Expected Return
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
      {
        label: 'A',
        value: 'more_9_percent',
        displayValue: 'More than 9% per annum',
        score: 1,
      },
      {
        label: 'B',
        value: '3_to_9_percent',
        displayValue: '3% to 9% per annum',
        score: 3,
      },
      {
        label: 'C',
        value: 'less_3_percent',
        displayValue: 'Less than 3% per annum',
        score: 5,
      },
    ],
  },

  // Question 8: Volatility Tolerance
  {
    name: 'Volatility Tolerance',
    displayName: 'Volatility Tolerance',
    description:
      'Most investments can fluctuate both up and down (i.e. volatility). How much could your investment fall in value over a 12 month period before you begin to feel concerned and anxious?',
    page: 'PROFILE',
    sequence: 11,
    questionNum: '8',
    questionDetail:
      'Most investments can fluctuate both up and down (i.e. volatility). How much could your investment fall in value over a 12 month period before you begin to feel concerned and anxious?',
    answerType: 'SINGLE',
    answerOptions: [
      {
        label: 'A',
        value: 'more_25_percent',
        displayValue: 'More than 25% — I accept high volatility',
        score: 1,
      },
      {
        label: 'B',
        value: 'up_to_25_percent',
        displayValue: 'Up to 25% — I can handle moderate swings',
        score: 5,
      },
      {
        label: 'C',
        value: 'up_to_5_percent',
        displayValue: 'Up to 5% — I prefer stability',
        score: 10,
      },
    ],
  },

  // Question 9: Reaction to Loss
  {
    name: 'Reaction to Loss',
    displayName: 'Reaction to Loss',
    description:
      'What would your reaction be if six months after placing your investment you discover that your portfolio had decreased in value by 20%?',
    page: 'PROFILE',
    sequence: 12,
    questionNum: '9',
    questionDetail:
      'What would your reaction be if six months after placing your investment you discover that your portfolio had decreased in value by 20%?',
    answerType: 'SINGLE',
    answerOptions: [
      {
        label: 'A',
        value: 'invest_more',
        displayValue: 'I would invest more to take advantage of lower prices',
        score: 1,
      },
      {
        label: 'B',
        value: 'calculated_risk',
        displayValue:
          'I accept this as a calculated risk and would hold my position',
        score: 3,
      },
      {
        label: 'C',
        value: 'cut_losses',
        displayValue: 'I would sell to cut my losses',
        score: 5,
      },
    ],
  },

  // Question 10: Capital Preservation Concern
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
      {
        label: 'A',
        value: 'high_risk_acceptable',
        displayValue:
          'Not concerned — I accept high risk for higher potential returns',
        score: 1,
      },
      {
        label: 'B',
        value: 'moderate_risk_acceptable',
        displayValue: 'Somewhat concerned — I accept moderate risk',
        score: 5,
      },
      {
        label: 'C',
        value: 'minimal_risk_acceptable',
        displayValue: 'Very concerned — capital preservation is my priority',
        score: 10,
      },
    ],
  },

  // Question 11: Income Requirements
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
      {
        label: 'A',
        value: 'small_income_capital_growth',
        displayValue:
          'Small income is acceptable — capital growth is the priority',
        score: 1,
      },
      {
        label: 'B',
        value: 'equal_income_growth',
        displayValue: 'An equal balance between income and capital growth',
        score: 3,
      },
      {
        label: 'C',
        value: 'substantial_fixed_income',
        displayValue: 'Substantial fixed income is the priority',
        score: 5,
      },
    ],
  },
];

/**
 * Confirmation Questions
 * If any answer is "Yes", investor is automatically classified as "Conservative"
 */
export const cipConfirmationQuestionSeedData: QuestionSeedData[] = [
  // Confirmation Question 1: Dependency on Assets
  {
    name: 'Asset Dependency Confirmation',
    displayName: 'Asset Dependency',
    description:
      'IMPORTANT: If your answer is yes to any of the questions below, then you will automatically be regarded as a "Conservative" Investor, regardless of your risk profile score determined in the previous section of this questionnaire.',
    page: 'CONFIRMATION',
    sequence: 1,
    questionNum: 'Q1',
    questionDetail:
      'Are you wholly dependent on the assets/cash that you will be using for investments/trades through your trading account with us to meet any current or anticipated payment requirements in the immediate future?',
    answerType: 'BOOLEAN',
    answerOptions: [
      {
        label: 'Yes',
        value: 'yes',
        score: 0, // Triggers conservative classification
      },
      {
        label: 'No',
        value: 'no',
        score: 0,
      },
    ],
    isConfirmation: true,
  },

  // Confirmation Question 2: Capital Protection Priority
  {
    name: 'Capital Protection Confirmation',
    displayName: 'Capital Protection',
    description: null,
    page: 'CONFIRMATION',
    sequence: 2,
    questionNum: 'Q2',
    questionDetail:
      'Is your primary investment concern to protect your investment capital, and you are unable to accept ANY loss in value in your investment capital?',
    answerType: 'BOOLEAN',
    answerOptions: [
      {
        label: 'Yes',
        value: 'yes',
        score: 0, // Triggers conservative classification
      },
      {
        label: 'No',
        value: 'no',
        score: 0,
      },
    ],
    isConfirmation: true,
  },
];

/**
 * Risk Profile Definitions
 */
export const riskProfileDefinitions = {
  AGGRESSIVE: {
    minScore: 0,
    maxScore: 30,
    name: 'Aggressive',
    description:
      'An Aggressive Investor is prepared to accept higher risks in order to obtain greater investment returns with a potential to lose all or more of his capital. An Aggressive Investor is comfortable with investments that are more volatile and bear a higher risk of loss of capital. An Aggressive Investor has a high appetite for speculative trading.',
  },
  BALANCED: {
    minScore: 31,
    maxScore: 47,
    name: 'Balanced',
    description:
      'A Balanced Investor seeks a mixture of capital growth and regular income from his investments. A Balanced Investor is therefore prepared to accept moderate amounts of risk to earn moderate potential returns. A Balanced Investor accepts that there is a real potential to lose at least part of his capital in seeking moderate returns. A Balanced Investor appreciates that there will be, even in times of stability, occasional periods of volatility and risk of loss of capital. A Balanced Investor may engage in speculative trading from time to time and particularly accepts that when times are uncertain, trading is more likely to be regarded as more inherently speculative.',
  },
  CONSERVATIVE: {
    minScore: 48,
    maxScore: 999,
    name: 'Conservative',
    description:
      'A Conservative Investor primarily seeks capital preservation, and a safe and regular income is a priority over capital growth. A Conservative Investor should seriously consider whether he should be putting his money in investments other than in fixed deposits.',
  },
};

/**
 * Combined seed data for all CIP questions
 */
export const questionSeedData: QuestionSeedData[] = [
  ...cipQuestionSeedData,
  ...cipConfirmationQuestionSeedData,
];
