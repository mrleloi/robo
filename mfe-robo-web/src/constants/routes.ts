export const ROUTES = {
  HOME: '/',
  LOGIN: '/login',
  AUTH_CALLBACK: '/auth/callback',

  ACCOUNT: {
    DASHBOARD: '/',
    PROFILE: '/profile',
  },

  OBJECTIVE: {
    GOAL: '/objective/goal',
    PORTFOLIO_STRATEGY: '/objective/portfolio-strategy',
    PORTFOLIO_STRATEGY_DETAIL: '/objective/portfolio-strategy/:id',
    CREATE_PROFILE: '/objective/create-profile',
    CONFIRM_RISK: '/objective/confirm-risk',
    RESULT: '/objective/result',
    INVESTMENT_PLAN: '/objective/investment-plan',
    BROWSE_FUNDS: '/objective/browse-funds',
  },

  REQUEST: {
    WITHDRAW: '/request/withdraw',
  },

  SETTINGS: {
    CHANGE_PASSWORD: '/settings/change_password',
  },

  OPEN_TRADING_ACCOUNT: '/open-trading-account',
} as const;
