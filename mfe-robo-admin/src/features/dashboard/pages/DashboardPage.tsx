import { useCurrentUser } from '../../../core/auth/hooks/useCurrentUser';
import { PageHeader } from '../../../core/components/PageHeader';
import { BackOfficeDashboard } from '../components/BackOfficeDashboard';
import { StaffDashboard } from '../components/StaffDashboard';
import { SystemAdminDashboard } from '../components/SystemAdminDashboard';
import { TradingRepDashboard } from '../components/TradingRepDashboard';

export default function DashboardPage() {
  const { user, isSystemAdmin, isBackOffice, isTR, isStaff } = useCurrentUser();

  const greeting = user?.firstName ? `Welcome back, ${user.firstName}` : 'Welcome back';

  return (
    <div>
      <PageHeader title="Dashboard" description={greeting} />

      {isSystemAdmin && <SystemAdminDashboard />}
      {isBackOffice && <BackOfficeDashboard />}
      {isTR && <TradingRepDashboard />}
      {isStaff && <StaffDashboard />}

      {/* Fallback for unknown roles */}
      {!isSystemAdmin && !isBackOffice && !isTR && !isStaff && (
        <p className="text-default-500">Welcome to the admin dashboard.</p>
      )}
    </div>
  );
}
