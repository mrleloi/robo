import { http, HttpResponse } from 'msw';

const API_BASE = 'http://localhost:3001/api';

export const handlers = [
  http.post(`${API_BASE}/v1/auth/login`, async ({ request }) => {
    const body = (await request.json()) as { username: string; password: string };

    if (body.username === 'test' && body.password === 'password') {
      return HttpResponse.json({
        token: 'mock-access-token',
        refreshToken: 'mock-refresh-token',
        tokenExpires: Date.now() + 3600000,
        user: {
          id: '1',
          username: 'test',
          role: 'CLIENT',
          firstName: 'Test',
          lastName: 'User',
          companyId: 'company-1',
          createdAt: '2024-01-01T00:00:00Z',
          updatedAt: '2024-01-01T00:00:00Z',
        },
      });
    }

    return HttpResponse.json({ message: 'Invalid credentials' }, { status: 401 });
  }),

  http.post(`${API_BASE}/v1/auth/logout`, () => {
    return HttpResponse.json({ message: 'Logged out successfully' });
  }),

  http.post(`${API_BASE}/v1/auth/refresh`, () => {
    return HttpResponse.json({
      token: 'new-access-token',
      refreshToken: 'new-refresh-token',
      tokenExpires: Date.now() + 3600000,
      user: {
        id: '1',
        username: 'test',
        role: 'CLIENT',
        firstName: 'Test',
        lastName: 'User',
        companyId: 'company-1',
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
      },
    });
  }),

  http.get(`${API_BASE}/v1/auth/me`, () => {
    return HttpResponse.json({
      id: '1',
      username: 'test',
      role: 'CLIENT',
      firstName: 'Test',
      lastName: 'User',
      companyId: 'company-1',
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: '2024-01-01T00:00:00Z',
    });
  }),

  http.get(`${API_BASE}/v1/clients/me/accounts`, () => {
    return HttpResponse.json({
      data: [
        {
          id: 'account-1',
          name: 'Main Account',
          status: 'ACTIVE',
          portfolio: {
            id: 'portfolio-1',
            name: 'Growth Portfolio',
            riskLevel: 'MODERATE',
          },
        },
      ],
    });
  }),

  http.get(`${API_BASE}/v1/portfolios/my-portfolios`, ({ request }) => {
    const url = new URL(request.url);
    const page = Number(url.searchParams.get('page') || '1');
    const limit = Number(url.searchParams.get('limit') || '20');

    return HttpResponse.json({
      data: [
        {
          id: 'portfolio-1',
          name: 'Growth Portfolio',
          description: 'A growth-focused portfolio',
          riskLevel: 'medium',
          userId: 'user-1',
          status: 'draft',
          isPrimary: true,
          createdAt: '2024-01-01T00:00:00Z',
          updatedAt: '2024-01-01T00:00:00Z',
        },
      ],
      total: 1,
      page,
      limit,
      totalPages: 1,
    });
  }),

  http.get(`${API_BASE}/v1/portfolios/:portfolioId`, ({ params }) => {
    return HttpResponse.json({
      id: params.portfolioId,
      name: 'Growth Portfolio',
      description: 'A growth-focused portfolio',
      riskLevel: 'medium',
      userId: 'user-1',
      status: 'draft',
      isPrimary: true,
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: '2024-01-01T00:00:00Z',
    });
  }),

  http.patch(`${API_BASE}/v1/portfolios/my-strategy`, async ({ request }) => {
    const body = (await request.json()) as { riskLevel: string };
    return HttpResponse.json({
      id: 'portfolio-1',
      name: 'Portfolio - Strategy Update',
      description: null,
      riskLevel: body.riskLevel,
      userId: 'user-1',
      status: 'active',
      isPrimary: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
  }),

  http.patch(`${API_BASE}/v1/portfolios/:portfolioId`, async ({ params, request }) => {
    const body = (await request.json()) as { name?: string; description?: string };
    return HttpResponse.json({
      id: params.portfolioId,
      name: body.name || 'Updated Portfolio',
      description: body.description || 'Updated description',
      riskLevel: 'medium',
      userId: 'user-1',
      status: 'active',
      isPrimary: true,
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: new Date().toISOString(),
    });
  }),

  http.delete(`${API_BASE}/v1/portfolios/:portfolioId`, () => {
    return new HttpResponse(null, { status: 204 });
  }),

  http.get(`${API_BASE}/v1/questionnaires/:questionGoal/questions`, () => {
    return HttpResponse.json([
      {
        id: 'q1',
        name: 'investment_horizon',
        displayName: 'Investment Horizon',
        page: '1',
        sequence: 1,
        questionDetail: 'What is your investment time horizon?',
        answerType: 'SINGLE_CHOICE',
        answerOptions: [
          { label: 'Less than 1 year', value: 'short', score: 1 },
          { label: '1-5 years', value: 'medium', score: 3 },
          { label: 'More than 5 years', value: 'long', score: 5 },
        ],
      },
    ]);
  }),

  http.post(`${API_BASE}/v1/questionnaires/:questionGoal/submissions`, () => {
    return HttpResponse.json({
      id: 'submission-1',
      userId: '1',
      questionGoal: 'RISK_PROFILE',
      answerDate: new Date().toISOString(),
      riskProfile: {
        type: 'MODERATE',
        name: 'Moderate',
        score: 50,
        isOverridden: false,
        description: 'Moderate risk tolerance',
      },
      createdAt: new Date().toISOString(),
    });
  }),

  http.get(`${API_BASE}/v1/questionnaires/:questionGoal/submissions`, () => {
    return HttpResponse.json([
      {
        id: 'submission-1',
        userId: '1',
        questionGoal: 'RISK_PROFILE',
        answerDate: '2024-01-01T00:00:00Z',
        riskProfile: {
          type: 'MODERATE',
          name: 'Moderate',
          score: 50,
          isOverridden: false,
          description: 'Moderate risk tolerance',
        },
        createdAt: '2024-01-01T00:00:00Z',
      },
    ]);
  }),

  http.get(
    `${API_BASE}/v1/questionnaires/:questionGoal/submissions/:submissionId`,
    ({ params }) => {
      return HttpResponse.json({
        id: params.submissionId,
        userId: '1',
        questionGoal: params.questionGoal,
        answerDate: '2024-01-01T00:00:00Z',
        riskProfile: {
          type: 'MODERATE',
          name: 'Moderate',
          score: 50,
          isOverridden: false,
          description: 'Moderate risk tolerance',
        },
        createdAt: '2024-01-01T00:00:00Z',
      });
    },
  ),

  http.get(`${API_BASE}/v1/funding-requests`, () => {
    return HttpResponse.json({
      data: [
        {
          id: 'funding-1',
          accountId: 'account-1',
          requesterId: '1',
          amount: 1000,
          currency: 'SGD',
          status: 'PENDING_APPROVAL',
          createdAt: '2024-01-01T00:00:00Z',
          updatedAt: '2024-01-01T00:00:00Z',
          createdBy: '1',
        },
      ],
      total: 1,
      page: 1,
      limit: 20,
      totalPages: 1,
    });
  }),

  http.get(`${API_BASE}/v1/funding-requests/:id`, ({ params }) => {
    return HttpResponse.json({
      id: params.id,
      accountId: 'account-1',
      requesterId: '1',
      amount: 1000,
      currency: 'SGD',
      status: 'PENDING_APPROVAL',
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: '2024-01-01T00:00:00Z',
      createdBy: '1',
    });
  }),

  http.post(`${API_BASE}/v1/funding-requests`, () => {
    return HttpResponse.json({
      id: 'funding-new',
      status: 'PENDING_APPROVAL',
      message: 'Funding request created successfully',
    });
  }),

  http.post(`${API_BASE}/v1/funding-requests/:id/approve`, ({ params }) => {
    return HttpResponse.json({
      id: params.id,
      status: 'APPROVED',
      message: 'Funding request approved',
    });
  }),

  http.post(`${API_BASE}/v1/funding-requests/:id/reject`, ({ params }) => {
    return HttpResponse.json({
      id: params.id,
      status: 'REJECTED',
      message: 'Funding request rejected',
    });
  }),

  http.get(`${API_BASE}/v1/withdraw-requests`, () => {
    return HttpResponse.json({
      data: [
        {
          id: 'withdraw-1',
          accountId: 'account-1',
          requesterId: '1',
          requestType: 'FUND_WITHDRAWAL',
          status: 'PENDING_APPROVAL',
          amount: 500,
          currency: 'SGD',
          createdAt: '2024-01-01T00:00:00Z',
          updatedAt: '2024-01-01T00:00:00Z',
          createdBy: '1',
        },
      ],
      total: 1,
      page: 1,
      limit: 20,
      totalPages: 1,
    });
  }),

  http.get(`${API_BASE}/v1/withdraw-requests/pending-approvals`, () => {
    return HttpResponse.json({
      data: [],
      total: 0,
      page: 1,
      limit: 20,
      totalPages: 0,
    });
  }),

  http.get(`${API_BASE}/v1/withdraw-requests/:id`, ({ params }) => {
    return HttpResponse.json({
      id: params.id,
      accountId: 'account-1',
      requesterId: '1',
      requestType: 'FUND_WITHDRAWAL',
      status: 'PENDING_APPROVAL',
      amount: 500,
      currency: 'SGD',
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: '2024-01-01T00:00:00Z',
      createdBy: '1',
    });
  }),

  http.post(`${API_BASE}/v1/withdraw-requests/fund-withdrawal`, () => {
    return HttpResponse.json({
      id: 'withdraw-new',
      status: 'DRAFT',
      message: 'Fund withdrawal request created',
    });
  }),

  http.post(`${API_BASE}/v1/withdraw-requests/request-cancellation`, () => {
    return HttpResponse.json({
      id: 'cancel-new',
      status: 'DRAFT',
      message: 'Request cancellation created',
    });
  }),

  http.post(`${API_BASE}/v1/withdraw-requests/investment-redemption`, () => {
    return HttpResponse.json({
      id: 'redemption-new',
      status: 'DRAFT',
      message: 'Investment redemption request created',
    });
  }),

  http.post(`${API_BASE}/v1/withdraw-requests/:id/submit`, ({ params }) => {
    return HttpResponse.json({
      id: params.id,
      status: 'PENDING_APPROVAL',
      message: 'Request submitted',
    });
  }),

  http.post(`${API_BASE}/v1/withdraw-requests/:id/approve`, ({ params }) => {
    return HttpResponse.json({
      id: params.id,
      status: 'APPROVED',
      message: 'Request approved',
    });
  }),

  http.post(`${API_BASE}/v1/withdraw-requests/:id/reject`, ({ params }) => {
    return HttpResponse.json({
      id: params.id,
      status: 'REJECTED',
      message: 'Request rejected',
    });
  }),

  http.post(`${API_BASE}/v1/withdraw-requests/:id/cancel`, ({ params }) => {
    return HttpResponse.json({
      id: params.id,
      status: 'CANCELLED',
      message: 'Request cancelled',
    });
  }),

  http.post(`${API_BASE}/v1/withdraw-requests/:id/process`, ({ params }) => {
    return HttpResponse.json({
      id: params.id,
      status: 'COMPLETED',
      message: 'Request processed',
    });
  }),

  http.get(`${API_BASE}/v1/accounts/:accountId/holdings`, ({ params }) => {
    return HttpResponse.json({
      accountId: params.accountId,
      holdings: [
        {
          instrumentId: 'inst-1',
          instrumentName: 'Apple Inc.',
          instrumentSymbol: 'AAPL',
          assetClass: 'Equity',
          market: 'US',
          quantity: 150,
          averageCost: 150.0,
          costBasis: 22500.0,
          latestPrice: 175.0,
          marketValue: 26250.0,
          unrealizedPL: 3750.0,
          unrealizedPLPercent: 16.67,
          currency: 'SGD',
          weight: 60,
        },
        {
          instrumentId: 'inst-2',
          instrumentName: 'US Treasury 10Y',
          instrumentSymbol: 'BOND1',
          assetClass: 'Fixed Income',
          market: 'US',
          quantity: 50,
          averageCost: 200.0,
          costBasis: 10000.0,
          latestPrice: 225.0,
          marketValue: 11250.0,
          unrealizedPL: 1250.0,
          unrealizedPLPercent: 12.5,
          currency: 'SGD',
          weight: 30,
        },
        {
          instrumentId: 'inst-3',
          instrumentName: 'SPDR Gold Trust',
          instrumentSymbol: 'GLD',
          assetClass: 'Commodities',
          market: 'US',
          quantity: 30,
          averageCost: 125.0,
          costBasis: 3750.0,
          latestPrice: 125.0,
          marketValue: 3750.0,
          unrealizedPL: 0,
          unrealizedPLPercent: 0,
          currency: 'SGD',
          weight: 10,
        },
      ],
      totalMarketValue: 41250.0,
      totalCostBasis: 36250.0,
      totalUnrealizedPL: 5000.0,
      totalUnrealizedPLPercent: 13.79,
      currency: 'SGD',
    });
  }),

  http.get(`${API_BASE}/v1/accounts/:accountId/summary`, ({ params }) => {
    return HttpResponse.json({
      accountId: params.accountId,
      accountName: 'Main Account',
      totalValue: 46250.0,
      cashBalance: 5000.0,
      holdingsValue: 41250.0,
      totalCostBasis: 36250.0,
      totalUnrealizedPL: 5000.0,
      totalUnrealizedPLPercent: 13.79,
      holdingsCount: 3,
      openOrdersCount: 0,
      currency: 'SGD',
    });
  }),

  http.get(`${API_BASE}/v1/accounts/:accountId/valuation-history`, ({ params }) => {
    return HttpResponse.json({
      accountId: params.accountId,
      data: [
        { date: '2024-08-31', totalValue: 36000 },
        { date: '2024-09-30', totalValue: 37500 },
        { date: '2024-10-31', totalValue: 38200 },
        { date: '2024-11-30', totalValue: 39800 },
        { date: '2024-12-31', totalValue: 40500 },
        { date: '2025-01-31', totalValue: 41250 },
      ],
      currency: 'SGD',
    });
  }),
];
