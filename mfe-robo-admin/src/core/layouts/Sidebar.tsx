import { Button } from '@heroui/react';
import {
  ArrowDownToLine,
  ArrowUpToLine,
  BarChart3,
  Briefcase,
  Building2,
  ClipboardList,
  Database,
  FileBarChart,
  FileText,
  FolderOpen,
  LayoutDashboard,
  LogOut,
  PieChart,
  Settings,
  Upload,
  UserCog,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router';

import { CloseIcon } from '../../assets/icons/CloseIcon';
import { createIcon } from '../../assets/icons/createIcon';
import logo from '../../assets/images/logo.png';
import { menuConfig } from '../../constants/menuConfig';
import { usePermissions } from '../auth/hooks/usePermissions';
import { useAuthStore } from '../auth/store/useAuthStore';
import { useSidebarStore } from './useSidebarStore';

const iconMap: Record<string, LucideIcon> = {
  LayoutDashboard,
  Users,
  FolderOpen,
  PieChart,
  Briefcase,
  BarChart3,
  FileText,
  ArrowDownToLine,
  ArrowUpToLine,
  ClipboardList,
  Database,
  Upload,
  FileBarChart,
  Building2,
  UserCog,
  Settings,
};

const SidebarToggleIcon = createIcon(
  () => (
    <>
      <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
      <line x1="9" y1="3" x2="9" y2="21" />
    </>
  ),
  { defaultSize: 18 },
);

export default function Sidebar() {
  const location = useLocation();
  const navigate = useNavigate();
  const { logout } = useAuthStore();
  const { isSidebarOpen, closeSidebar, isDesktopOpen, toggleDesktopSidebar } = useSidebarStore();
  const { hasPermission } = usePermissions();

  const handleLogout = () => {
    logout().then(() => {
      navigate('/login');
    });
  };

  const isActive = (path: string) => {
    return location.pathname === path;
  };

  // Filter menu sections based on permissions
  const visibleSections = menuConfig
    .map((section) => ({
      ...section,
      items: section.items.filter(
        (item) => item.permission === null || hasPermission(item.permission),
      ),
    }))
    .filter((section) => section.items.length > 0);

  return (
    <>
      {/* Backdrop overlay for mobile */}
      {isSidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm lg:hidden"
          onClick={closeSidebar}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`
          fixed inset-y-0 left-0 z-50
          w-[280px] bg-surface min-h-0 flex flex-col shrink-0
          rounded-2xl
          transform transition-all duration-300 ease-in-out
          ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}
          ${isDesktopOpen ? 'lg:static lg:translate-x-0' : 'lg:hidden'}
        `}
      >
        {/* Close button for mobile */}
        <Button
          variant="ghost"
          size="sm"
          isIconOnly
          onPress={closeSidebar}
          className="lg:hidden absolute top-3 right-3 text-foreground/40 hover:text-foreground"
          aria-label="Close menu"
        >
          <CloseIcon size={20} />
        </Button>

        {/* Logo & Toggle */}
        <div className="flex items-center justify-between px-5 pt-5 pb-2">
          <Link to="/" className="no-underline flex items-center gap-2">
            <img src={logo} alt="UTRADE Robo Admin" className="h-8" />
            <span className="text-[10px] font-semibold uppercase tracking-wider bg-primary/15 text-primary px-1.5 py-0.5 rounded">
              Admin
            </span>
          </Link>
          <Button
            variant="ghost"
            size="sm"
            isIconOnly
            onPress={toggleDesktopSidebar}
            className="hidden lg:flex text-foreground/40 hover:text-foreground"
            aria-label="Toggle sidebar"
          >
            <SidebarToggleIcon size={18} />
          </Button>
        </div>

        {/* Menu Sections */}
        <nav className="flex-1 px-3 pt-4 overflow-y-auto scroll-area">
          {visibleSections.map((section) => (
            <div key={section.label} className="mb-5">
              <p className="px-3 mb-2 text-xs font-medium text-foreground/40">{section.label}</p>

              <div className="flex flex-col gap-0.5">
                {section.items.map((item) => {
                  const Icon = iconMap[item.icon];
                  const active = isActive(item.path);

                  return (
                    <Link
                      key={item.path}
                      to={item.path}
                      onClick={closeSidebar}
                      className={`flex items-center gap-3 px-3 py-2.5 text-[14px] rounded-xl transition-colors no-underline ${
                        active
                          ? 'bg-primary/10 text-primary font-medium'
                          : 'text-foreground/70 hover:bg-default/40 hover:text-foreground'
                      }`}
                    >
                      {Icon && <Icon size={18} />}
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Logout */}
        <div className="px-3 py-4">
          <Button
            variant="ghost"
            fullWidth
            onPress={handleLogout}
            className="flex items-center gap-3 px-3 py-2.5 text-sm text-danger rounded-xl hover:bg-danger/10"
          >
            <LogOut size={18} />
            <span>Logout</span>
          </Button>
        </div>
      </aside>
    </>
  );
}
