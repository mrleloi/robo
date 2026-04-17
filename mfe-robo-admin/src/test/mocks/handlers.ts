import { http, HttpResponse } from 'msw';

const API_BASE = 'http://localhost:3002/api';

export const handlers = [
  http.post(`${API_BASE}/v1/auth/login`, async ({ request }) => {
    const body = (await request.json()) as { username: string; password: string };

    if (body.username === 'admin' && body.password === 'password') {
      return HttpResponse.json({
        token: 'mock-access-token',
        refreshToken: 'mock-refresh-token',
        tokenExpires: Date.now() + 3600000,
        user: {
          id: '1',
          username: 'admin',
          roleId: '1',
          firstName: 'Admin',
          lastName: 'User',
          companyId: '1',
          contactId: null,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      });
    }

    return HttpResponse.json({ message: 'Invalid credentials' }, { status: 401 });
  }),

  http.get(`${API_BASE}/v1/auth/me`, () => {
    return HttpResponse.json({
      id: '1',
      username: 'admin',
      roleId: '1',
      firstName: 'Admin',
      lastName: 'User',
      companyId: '1',
      contactId: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
  }),

  http.post(`${API_BASE}/v1/auth/logout`, () => {
    return HttpResponse.json({ success: true });
  }),

  http.post(`${API_BASE}/v1/auth/refresh`, () => {
    return HttpResponse.json({
      token: 'mock-new-access-token',
      refreshToken: 'mock-new-refresh-token',
      tokenExpires: Date.now() + 3600000,
      user: {
        id: '1',
        username: 'admin',
        roleId: '1',
        firstName: 'Admin',
        lastName: 'User',
        companyId: '1',
        contactId: null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    });
  }),

  http.get(`${API_BASE}/v1/portfolio-templates`, ({ request }) => {
    const url = new URL(request.url);
    const page = Number(url.searchParams.get('page')) || 1;
    const limit = Number(url.searchParams.get('limit')) || 10;

    return HttpResponse.json({
      data: [
        {
          id: '1',
          name: 'Conservative Portfolio',
          description: 'Low risk portfolio',
          companyId: '1',
          riskLevel: 'low',
          createdAt: new Date().toISOString(),
          updatedAt: null,
          details: [],
        },
        {
          id: '2',
          name: 'Balanced Portfolio',
          description: 'Medium risk portfolio',
          companyId: '1',
          riskLevel: 'medium',
          createdAt: new Date().toISOString(),
          updatedAt: null,
          details: [],
        },
      ],
      total: 2,
      page,
      limit,
      totalPages: 1,
    });
  }),

  http.get(`${API_BASE}/v1/portfolio-templates/:id`, ({ params }) => {
    const { id } = params;
    return HttpResponse.json({
      id,
      name: 'Test Portfolio',
      description: 'Test description',
      companyId: '1',
      riskLevel: 'medium',
      createdAt: new Date().toISOString(),
      updatedAt: null,
      details: [
        {
          id: '1',
          lineId: 1,
          instrumentId: '1',
          weightage: 50,
          instrument: {
            id: '1',
            shortName: 'STI ETF',
            name: 'Straits Times Index ETF',
            ticker: 'ES3',
            isin: 'SG1234567890',
          },
        },
      ],
    });
  }),

  http.post(`${API_BASE}/v1/portfolio-templates`, async ({ request }) => {
    const body = (await request.json()) as Record<string, unknown>;
    return HttpResponse.json({
      id: 'new-1',
      ...body,
      createdAt: new Date().toISOString(),
      updatedAt: null,
    });
  }),

  http.patch(`${API_BASE}/v1/portfolio-templates/:id`, async ({ params, request }) => {
    const { id } = params;
    const body = (await request.json()) as Record<string, unknown>;
    return HttpResponse.json({
      id,
      ...body,
      updatedAt: new Date().toISOString(),
    });
  }),

  http.delete(`${API_BASE}/v1/portfolio-templates/:id`, () => {
    return new HttpResponse(null, { status: 204 });
  }),

  http.post(`${API_BASE}/v1/portfolio-templates/:id/copy`, async ({ params, request }) => {
    const body = (await request.json()) as Record<string, unknown>;
    return HttpResponse.json({
      id: `copy-${params.id}`,
      ...body,
      createdAt: new Date().toISOString(),
      updatedAt: null,
    });
  }),

  http.get(`${API_BASE}/v1/instruments`, ({ request }) => {
    const url = new URL(request.url);
    const page = Number(url.searchParams.get('page')) || 1;
    const limit = Number(url.searchParams.get('limit')) || 10;

    return HttpResponse.json({
      data: [
        {
          id: '1',
          shortName: 'STI ETF',
          name: 'Straits Times Index ETF',
          ticker: 'ES3',
          isin: 'SG1234567890',
          assetClass: 'Equity',
          market: 'SGX',
          status: 'active',
        },
        {
          id: '2',
          shortName: 'ABF Bond',
          name: 'ABF Singapore Bond Index Fund',
          ticker: 'A35',
          isin: 'SG9876543210',
          assetClass: 'Bond',
          market: 'SGX',
          status: 'active',
        },
      ],
      total: 2,
      page,
      limit,
      totalPages: 1,
    });
  }),

  http.get(`${API_BASE}/v1/withdrawal-requests`, ({ request }) => {
    const url = new URL(request.url);
    const page = Number(url.searchParams.get('page')) || 1;
    const limit = Number(url.searchParams.get('limit')) || 10;

    return HttpResponse.json({
      data: [
        {
          id: '1',
          accountId: 'acc-1',
          amount: 10000,
          status: 'pending',
          requestedAt: new Date().toISOString(),
          processedAt: null,
        },
        {
          id: '2',
          accountId: 'acc-2',
          amount: 5000,
          status: 'approved',
          requestedAt: new Date().toISOString(),
          processedAt: new Date().toISOString(),
        },
      ],
      total: 2,
      page,
      limit,
      totalPages: 1,
    });
  }),

  http.get(`${API_BASE}/v1/portfolio-requests`, ({ request }) => {
    const url = new URL(request.url);
    const page = Number(url.searchParams.get('page')) || 1;
    const limit = Number(url.searchParams.get('limit')) || 10;

    return HttpResponse.json({
      data: [
        {
          id: '1',
          clientId: 'client-1',
          status: 'pending',
          riskLevel: 'medium',
          createdAt: new Date().toISOString(),
        },
      ],
      total: 1,
      page,
      limit,
      totalPages: 1,
    });
  }),

  http.get(`${API_BASE}/v1/portfolios/export`, () => {
    const buf = new Uint8Array([0x50, 0x4b, 0x03, 0x04]).buffer;
    return HttpResponse.arrayBuffer(buf, {
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': 'attachment; filename="user-portfolios-test.xlsx"',
      },
    });
  }),

  http.get(`${API_BASE}/v1/portfolios/export-allocations`, () => {
    const buf = new Uint8Array([0x50, 0x4b, 0x03, 0x04]).buffer;
    return HttpResponse.arrayBuffer(buf, {
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': 'attachment; filename="portfolio-allocations-test.xlsx"',
      },
    });
  }),
];
