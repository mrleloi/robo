import { lazy, Suspense, useEffect } from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Navigate, Route, Routes } from 'react-router';
import { Toaster } from 'sonner';

import { ProtectedRoute } from './core/auth/components/ProtectedRoute';
import { useAuthStore } from './core/auth/store/useAuthStore';
import { NotFoundPage } from './core/components/NotFoundPage';
import { UnauthorizedPage } from './core/components/UnauthorizedPage';
import AppLayout from './core/layouts/AppLayout';
import LoginPage from './features/login/pages/LoginPage';

const DashboardPage = lazy(() => import('./features/dashboard/pages/DashboardPage'));
const ClientListPage = lazy(() => import('./features/client-management/pages/ClientListPage'));
const ClientDetailPage = lazy(() => import('./features/client-management/pages/ClientDetailPage'));
const AccountGroupListPage = lazy(
  () => import('./features/account-groups/pages/AccountGroupListPage'),
);
const AccountGroupDetailPage = lazy(
  () => import('./features/account-groups/pages/AccountGroupDetailPage'),
);
const PortfolioTemplateListPage = lazy(
  () => import('./features/portfolio-management/pages/PortfolioTemplateListPage'),
);
const PortfolioTemplateDetailPage = lazy(
  () => import('./features/portfolio-management/pages/PortfolioTemplateDetailPage'),
);
const UserPortfolioListPage = lazy(
  () => import('./features/portfolio-management/pages/UserPortfolioListPage'),
);
const UserPortfolioDetailPage = lazy(
  () => import('./features/portfolio-management/pages/UserPortfolioDetailPage'),
);
const InstrumentListPage = lazy(() => import('./features/instruments/pages/InstrumentListPage'));
const InstrumentDetailPage = lazy(
  () => import('./features/instruments/pages/InstrumentDetailPage'),
);
const PortfolioRequestListPage = lazy(
  () => import('./features/portfolio-requests/pages/PortfolioRequestListPage'),
);
const PortfolioRequestDetailPage = lazy(
  () => import('./features/portfolio-requests/pages/PortfolioRequestDetailPage'),
);
const WithdrawalListPage = lazy(
  () => import('./features/withdrawal-requests/pages/WithdrawalListPage'),
);
const WithdrawalDetailPage = lazy(
  () => import('./features/withdrawal-requests/pages/WithdrawalDetailPage'),
);
const FundingListPage = lazy(() => import('./features/funding-requests/pages/FundingListPage'));
const FundingDetailPage = lazy(() => import('./features/funding-requests/pages/FundingDetailPage'));
const QuestionnaireListPage = lazy(
  () => import('./features/questionnaires/pages/QuestionnaireListPage'),
);
const QuestionnaireDetailPage = lazy(
  () => import('./features/questionnaires/pages/QuestionnaireDetailPage'),
);
const ClientSubmissionsPage = lazy(
  () => import('./features/questionnaires/pages/ClientSubmissionsPage'),
);
const HoldingsOverviewPage = lazy(() => import('./features/holdings/pages/HoldingsOverviewPage'));
const AccountHoldingDetailPage = lazy(
  () => import('./features/holdings/pages/AccountHoldingDetailPage'),
);
const ImportDashboardPage = lazy(() => import('./features/import/pages/ImportDashboardPage'));
const ImportDetailPage = lazy(() => import('./features/import/pages/ImportDetailPage'));
const NewImportPage = lazy(() => import('./features/import/pages/NewImportPage'));
const ReportsPage = lazy(() => import('./features/reports/pages/ReportsPage'));
const ReportViewerPage = lazy(() => import('./features/reports/pages/ReportViewerPage'));
const OrganizationPage = lazy(() => import('./features/organization/pages/OrganizationPage'));
const UserListPage = lazy(() => import('./features/user-management/pages/UserListPage'));
const UserDetailPage = lazy(() => import('./features/user-management/pages/UserDetailPage'));
const RoleManagementPage = lazy(
  () => import('./features/user-management/pages/RoleManagementPage'),
);
const SystemSettingsPage = lazy(
  () => import('./features/system-settings/pages/SystemSettingsPage'),
);

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000,
      gcTime: 10 * 60 * 1000,
      refetchOnWindowFocus: false,
      refetchOnMount: true,
      retry: 1,
    },
  },
});

export default function App() {
  const restoreSession = useAuthStore((state) => state.restoreSession);

  useEffect(() => {
    restoreSession();
  }, [restoreSession]);

  return (
    <QueryClientProvider client={queryClient}>
      <Toaster position="top-right" richColors closeButton />
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/login" element={<LoginPage />} />

        {/* Protected shell — requires authentication */}
        <Route element={<ProtectedRoute />}>
          <Route element={<AppLayout />}>
            {/* Dashboard */}
            <Route
              path="/dashboard"
              element={
                <Suspense fallback={<div className="p-6">Loading...</div>}>
                  <DashboardPage />
                </Suspense>
              }
            />

            {/* Client Management */}
            <Route element={<ProtectedRoute permission="clients:read" />}>
              <Route
                path="/clients"
                element={
                  <Suspense fallback={<div className="p-6">Loading...</div>}>
                    <ClientListPage />
                  </Suspense>
                }
              />
              <Route
                path="/clients/:clientId"
                element={
                  <Suspense fallback={<div className="p-6">Loading...</div>}>
                    <ClientDetailPage />
                  </Suspense>
                }
              />
            </Route>

            {/* Account Groups */}
            <Route element={<ProtectedRoute permission="account-groups:read" />}>
              <Route
                path="/account-groups"
                element={
                  <Suspense fallback={<div className="p-6">Loading...</div>}>
                    <AccountGroupListPage />
                  </Suspense>
                }
              />
              <Route
                path="/account-groups/:id"
                element={
                  <Suspense fallback={<div className="p-6">Loading...</div>}>
                    <AccountGroupDetailPage />
                  </Suspense>
                }
              />
            </Route>

            {/* Portfolio Templates */}
            <Route element={<ProtectedRoute permission="portfolio-templates:read" />}>
              <Route
                path="/portfolio-templates"
                element={
                  <Suspense fallback={<div className="p-6">Loading...</div>}>
                    <PortfolioTemplateListPage />
                  </Suspense>
                }
              />
              <Route
                path="/portfolio-templates/:id"
                element={
                  <Suspense fallback={<div className="p-6">Loading...</div>}>
                    <PortfolioTemplateDetailPage />
                  </Suspense>
                }
              />
            </Route>

            {/* User Portfolios */}
            <Route element={<ProtectedRoute permission="portfolios:read" />}>
              <Route
                path="/user-portfolios"
                element={
                  <Suspense fallback={<div className="p-6">Loading...</div>}>
                    <UserPortfolioListPage />
                  </Suspense>
                }
              />
              <Route
                path="/user-portfolios/:id"
                element={
                  <Suspense fallback={<div className="p-6">Loading...</div>}>
                    <UserPortfolioDetailPage />
                  </Suspense>
                }
              />
            </Route>

            {/* Instruments */}
            <Route element={<ProtectedRoute permission="instruments:read" />}>
              <Route
                path="/instruments"
                element={
                  <Suspense fallback={<div className="p-6">Loading...</div>}>
                    <InstrumentListPage />
                  </Suspense>
                }
              />
              <Route
                path="/instruments/:id"
                element={
                  <Suspense fallback={<div className="p-6">Loading...</div>}>
                    <InstrumentDetailPage />
                  </Suspense>
                }
              />
            </Route>

            {/* Portfolio Requests */}
            <Route element={<ProtectedRoute permission="portfolio-requests:read" />}>
              <Route
                path="/portfolio-requests"
                element={
                  <Suspense fallback={<div className="p-6">Loading...</div>}>
                    <PortfolioRequestListPage />
                  </Suspense>
                }
              />
              <Route
                path="/portfolio-requests/:id"
                element={
                  <Suspense fallback={<div className="p-6">Loading...</div>}>
                    <PortfolioRequestDetailPage />
                  </Suspense>
                }
              />
            </Route>

            {/* Withdrawal Requests */}
            <Route element={<ProtectedRoute permission="withdraw-requests:read" />}>
              <Route
                path="/withdrawal-requests"
                element={
                  <Suspense fallback={<div className="p-6">Loading...</div>}>
                    <WithdrawalListPage />
                  </Suspense>
                }
              />
              <Route
                path="/withdrawal-requests/:id"
                element={
                  <Suspense fallback={<div className="p-6">Loading...</div>}>
                    <WithdrawalDetailPage />
                  </Suspense>
                }
              />
            </Route>

            {/* Funding Requests */}
            <Route element={<ProtectedRoute permission="funding-requests:read" />}>
              <Route
                path="/funding-requests"
                element={
                  <Suspense fallback={<div className="p-6">Loading...</div>}>
                    <FundingListPage />
                  </Suspense>
                }
              />
              <Route
                path="/funding-requests/:id"
                element={
                  <Suspense fallback={<div className="p-6">Loading...</div>}>
                    <FundingDetailPage />
                  </Suspense>
                }
              />
            </Route>

            {/* Questionnaires */}
            <Route element={<ProtectedRoute permission="questionnaires:read" />}>
              <Route
                path="/questionnaires"
                element={
                  <Suspense fallback={<div className="p-6">Loading...</div>}>
                    <QuestionnaireListPage />
                  </Suspense>
                }
              />
              <Route
                path="/questionnaires/:id"
                element={
                  <Suspense fallback={<div className="p-6">Loading...</div>}>
                    <QuestionnaireDetailPage />
                  </Suspense>
                }
              />
              <Route
                path="/questionnaires/:id/submissions"
                element={
                  <Suspense fallback={<div className="p-6">Loading...</div>}>
                    <ClientSubmissionsPage />
                  </Suspense>
                }
              />
            </Route>

            {/* Holdings */}
            <Route element={<ProtectedRoute permission="holdings:read" />}>
              <Route
                path="/holdings"
                element={
                  <Suspense fallback={<div className="p-6">Loading...</div>}>
                    <HoldingsOverviewPage />
                  </Suspense>
                }
              />
              <Route
                path="/holdings/:accountId"
                element={
                  <Suspense fallback={<div className="p-6">Loading...</div>}>
                    <AccountHoldingDetailPage />
                  </Suspense>
                }
              />
            </Route>

            {/* Import */}
            <Route element={<ProtectedRoute permission="import:read" />}>
              <Route
                path="/import"
                element={
                  <Suspense fallback={<div className="p-6">Loading...</div>}>
                    <ImportDashboardPage />
                  </Suspense>
                }
              />
              <Route
                path="/import/new"
                element={
                  <Suspense fallback={<div className="p-6">Loading...</div>}>
                    <NewImportPage />
                  </Suspense>
                }
              />
              <Route
                path="/import/:batchId"
                element={
                  <Suspense fallback={<div className="p-6">Loading...</div>}>
                    <ImportDetailPage />
                  </Suspense>
                }
              />
            </Route>

            {/* Reports */}
            <Route element={<ProtectedRoute permission="reports:read" />}>
              <Route
                path="/reports"
                element={
                  <Suspense fallback={<div className="p-6">Loading...</div>}>
                    <ReportsPage />
                  </Suspense>
                }
              />
              <Route
                path="/reports/:reportType"
                element={
                  <Suspense fallback={<div className="p-6">Loading...</div>}>
                    <ReportViewerPage />
                  </Suspense>
                }
              />
            </Route>

            {/* Organization */}
            <Route element={<ProtectedRoute permission="settings:manage" />}>
              <Route
                path="/organization"
                element={
                  <Suspense fallback={<div className="p-6">Loading...</div>}>
                    <OrganizationPage />
                  </Suspense>
                }
              />
            </Route>

            {/* User Management */}
            <Route element={<ProtectedRoute permission="users:read" />}>
              <Route
                path="/user-management"
                element={
                  <Suspense fallback={<div className="p-6">Loading...</div>}>
                    <UserListPage />
                  </Suspense>
                }
              />
              <Route
                path="/user-management/:id"
                element={
                  <Suspense fallback={<div className="p-6">Loading...</div>}>
                    <UserDetailPage />
                  </Suspense>
                }
              />
            </Route>

            {/* Roles */}
            <Route element={<ProtectedRoute permission="users:read" />}>
              <Route
                path="/roles"
                element={
                  <Suspense fallback={<div className="p-6">Loading...</div>}>
                    <RoleManagementPage />
                  </Suspense>
                }
              />
            </Route>

            {/* System Settings */}
            <Route element={<ProtectedRoute permission="settings:read" />}>
              <Route
                path="/system-settings"
                element={
                  <Suspense fallback={<div className="p-6">Loading...</div>}>
                    <SystemSettingsPage />
                  </Suspense>
                }
              />
            </Route>

            {/* Unauthorized */}
            <Route path="/unauthorized" element={<UnauthorizedPage />} />

            {/* Not Found */}
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Route>
      </Routes>
    </QueryClientProvider>
  );
}
