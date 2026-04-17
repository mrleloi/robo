import { describe, expect, it } from 'vitest';

import { ROUTES } from './routes';

describe('ROUTES', () => {
  it('has static routes', () => {
    expect(ROUTES.LOGIN).toBe('/login');
    expect(ROUTES.DASHBOARD).toBe('/dashboard');
    expect(ROUTES.UNAUTHORIZED).toBe('/unauthorized');
    expect(ROUTES.CLIENTS).toBe('/clients');
    expect(ROUTES.ACCOUNT_GROUPS).toBe('/account-groups');
    expect(ROUTES.PORTFOLIO_TEMPLATES).toBe('/portfolio-templates');
    expect(ROUTES.USER_PORTFOLIOS).toBe('/user-portfolios');
    expect(ROUTES.INSTRUMENTS).toBe('/instruments');
    expect(ROUTES.PORTFOLIO_REQUESTS).toBe('/portfolio-requests');
    expect(ROUTES.WITHDRAWAL_REQUESTS).toBe('/withdrawal-requests');
    expect(ROUTES.FUNDING_REQUESTS).toBe('/funding-requests');
    expect(ROUTES.QUESTIONNAIRES).toBe('/questionnaires');
    expect(ROUTES.HOLDINGS).toBe('/holdings');
    expect(ROUTES.IMPORT).toBe('/import');
    expect(ROUTES.IMPORT_NEW).toBe('/import/new');
    expect(ROUTES.REPORTS).toBe('/reports');
    expect(ROUTES.ORGANIZATION).toBe('/organization');
    expect(ROUTES.USER_MANAGEMENT).toBe('/user-management');
    expect(ROUTES.ROLES).toBe('/roles');
    expect(ROUTES.SYSTEM_SETTINGS).toBe('/system-settings');
  });

  it('has dynamic route functions', () => {
    expect(ROUTES.CLIENT_DETAIL('c1')).toBe('/clients/c1');
    expect(ROUTES.ACCOUNT_GROUP_DETAIL('ag1')).toBe('/account-groups/ag1');
    expect(ROUTES.PORTFOLIO_TEMPLATE_DETAIL('pt1')).toBe('/portfolio-templates/pt1');
    expect(ROUTES.USER_PORTFOLIO_DETAIL('up1')).toBe('/user-portfolios/up1');
    expect(ROUTES.INSTRUMENT_DETAIL('i1')).toBe('/instruments/i1');
    expect(ROUTES.PORTFOLIO_REQUEST_DETAIL('pr1')).toBe('/portfolio-requests/pr1');
    expect(ROUTES.WITHDRAWAL_REQUEST_DETAIL('wr1')).toBe('/withdrawal-requests/wr1');
    expect(ROUTES.FUNDING_REQUEST_DETAIL('fr1')).toBe('/funding-requests/fr1');
    expect(ROUTES.QUESTIONNAIRE_DETAIL('q1')).toBe('/questionnaires/q1');
    expect(ROUTES.HOLDING_DETAIL('h1')).toBe('/holdings/h1');
    expect(ROUTES.IMPORT_DETAIL('b1')).toBe('/import/b1');
    expect(ROUTES.USER_DETAIL('u1')).toBe('/user-management/u1');
  });
});
