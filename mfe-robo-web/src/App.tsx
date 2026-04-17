import { useEffect } from 'react';

import AppLayout from '@/layouts/AppLayout';
import { useAuthStore } from '@/store/useAuthStore';
import { ToastProvider } from '@heroui/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Route, Routes } from 'react-router';

import AccountProfilePage from '@/routes/account-profile';
import AuthCallbackPage from '@/routes/auth-callback';
import BrowseFundsPage from '@/routes/browse-funds';
import ChangePasswordPage from '@/routes/change-password';
import ConfirmRiskPage from '@/routes/confirm-risk';
import CreateProfilePage from '@/routes/create-profile';
import DashboardPage from '@/routes/dashboard';
import GoalPage from '@/routes/goal';
import InvestmentPlanPage from '@/routes/investment-plan';
import LoginPage from '@/routes/login';
import OpenTradingAccountPage from '@/routes/open-trading-account';
import PortfolioStrategyPage from '@/routes/portfolio-strategy';
import PortfolioStrategyDetailPage from '@/routes/portfolio-strategy-detail';
import ResultPage from '@/routes/result';
import WithdrawPage from '@/routes/withdraw';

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
      <ToastProvider />
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/auth/callback" element={<AuthCallbackPage />} />
        <Route path="/open-trading-account" element={<OpenTradingAccountPage />} />

        <Route element={<AppLayout />}>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/objective/goal" element={<GoalPage />} />
          <Route path="/objective/portfolio-strategy" element={<PortfolioStrategyPage />} />
          <Route
            path="/objective/portfolio-strategy/:id"
            element={<PortfolioStrategyDetailPage />}
          />
          <Route path="/objective/create-profile" element={<CreateProfilePage />} />
          <Route path="/objective/confirm-risk" element={<ConfirmRiskPage />} />
          <Route path="/objective/result" element={<ResultPage />} />
          <Route path="/objective/investment-plan" element={<InvestmentPlanPage />} />
          <Route path="/objective/browse-funds" element={<BrowseFundsPage />} />
          <Route path="/request/withdraw" element={<WithdrawPage />} />
          <Route path="/settings/change_password" element={<ChangePasswordPage />} />
          <Route path="/profile" element={<AccountProfilePage />} />
        </Route>
      </Routes>
    </QueryClientProvider>
  );
}
