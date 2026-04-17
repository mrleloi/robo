import { useState } from 'react';

import { ROUTES } from '@/constants/routes';
import { useAuthStore } from '@/store/useAuthStore';
import { useSidebarStore } from '@/store/useSidebarStore';
import { Link, useLocation, useNavigate } from 'react-router';

import ChevronDown from '@/assets/icons/ChevronDown';
import ChevronRight from '@/assets/icons/ChevronRight';
import { Clock } from '@/assets/icons/Clock';
import { CloseIcon } from '@/assets/icons/CloseIcon';
import { HomeIcon } from '@/assets/icons/HomeIcon';
import Lock from '@/assets/icons/Lock';
import Send from '@/assets/icons/Send';
import User from '@/assets/icons/User';
import logo from '@/assets/images/logo.png';

function SidebarToggleIcon({ size = 18 }: { readonly size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
      <line x1="9" y1="3" x2="9" y2="21" />
    </svg>
  );
}

interface MenuItem {
  name: string;
  path?: string;
  icon?: React.ComponentType<{ size?: number; color?: string }>;
  children?: MenuItem[];
}

interface MenuSection {
  label: string;
  items: MenuItem[];
}

const menuSections: MenuSection[] = [
  {
    label: 'OVERVIEW',
    items: [
      { name: 'Dashboard', path: ROUTES.ACCOUNT.DASHBOARD, icon: HomeIcon },
      {
        name: 'Goals/Portfolio',
        icon: Clock,
        children: [
          { name: 'Goal', path: ROUTES.OBJECTIVE.GOAL },
          { name: 'Portfolio Strategy', path: ROUTES.OBJECTIVE.PORTFOLIO_STRATEGY },
        ],
      },
    ],
  },
  {
    label: 'ACCOUNT',
    items: [
      { name: 'Request', path: ROUTES.REQUEST.WITHDRAW, icon: Send },
      { name: 'Profile', path: ROUTES.ACCOUNT.PROFILE, icon: User },
    ],
  },
  {
    label: 'SETTINGS',
    items: [{ name: 'Change Password', path: ROUTES.SETTINGS.CHANGE_PASSWORD, icon: Lock }],
  },
];

const TR_ROLE = 'trading-representative';

export default function Sidebar() {
  const location = useLocation();
  const navigate = useNavigate();
  const [expandedItems, setExpandedItems] = useState<string[]>([]);
  const { logout, user } = useAuthStore();
  const { isSidebarOpen, closeSidebar, isDesktopOpen, toggleDesktopSidebar } = useSidebarStore();
  const isTr = user?.role === TR_ROLE;

  const handleLogout = async () => {
    await logout();
    navigate(ROUTES.LOGIN);
  };

  const toggleItem = (name: string) => {
    setExpandedItems((prev) =>
      prev.includes(name) ? prev.filter((item) => item !== name) : [...prev, name],
    );
  };

  const isActive = (path?: string) => {
    if (!path) return false;
    return location.pathname === path;
  };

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
        <button
          onClick={closeSidebar}
          className="lg:hidden absolute top-3 right-3 p-2 text-foreground/40 hover:text-foreground hover:bg-default/50 rounded-lg transition-colors cursor-pointer"
          aria-label="Close menu"
        >
          <CloseIcon size={20} />
        </button>

        {/* Logo & Toggle */}
        <div className="flex items-center justify-between px-5 pt-5 pb-2">
          <Link to="/" className="no-underline flex items-center gap-2">
            <img src={logo} alt="UTRADE Robo" className="h-8" />
            <span
              className={`text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded ${isTr ? 'bg-amber-100 text-amber-700' : 'bg-primary/15 text-primary'}`}
            >
              {isTr ? 'TR' : 'Client'}
            </span>
          </Link>
          <button
            onClick={toggleDesktopSidebar}
            className="hidden lg:flex items-center justify-center w-8 h-8 rounded-lg text-foreground/40 hover:text-foreground hover:bg-default/40 transition-colors cursor-pointer"
            aria-label="Toggle sidebar"
          >
            <SidebarToggleIcon size={18} />
          </button>
        </div>

        {/* Menu Sections */}
        <nav className="flex-1 px-3 pt-4 overflow-y-auto scroll-area">
          {menuSections.map((section) => (
            <div key={section.label} className="mb-5">
              <p className="px-3 mb-2 text-xs font-medium text-foreground/40">{section.label}</p>

              <div className="flex flex-col gap-0.5">
                {section.items.map((item) => {
                  const Icon = item.icon;
                  const active = isActive(item.path);

                  return (
                    <div key={item.name}>
                      {item.children ? (
                        <>
                          <button
                            type="button"
                            onClick={() => toggleItem(item.name)}
                            className={`w-full flex items-center gap-3 px-3 py-2.5 text-[14px] rounded-xl transition-colors cursor-pointer border-0 bg-transparent ${
                              expandedItems.includes(item.name)
                                ? 'text-foreground font-medium'
                                : 'text-foreground/70 hover:bg-default/40 hover:text-foreground'
                            }`}
                          >
                            {Icon && <Icon size={18} color="currentColor" />}
                            <span className="flex-1 text-left">{item.name}</span>
                            {expandedItems.includes(item.name) ? (
                              <ChevronDown size={14} />
                            ) : (
                              <ChevronRight size={14} />
                            )}
                          </button>
                          <div
                            className={`overflow-hidden transition-all duration-200 ${
                              expandedItems.includes(item.name) ? 'max-h-40' : 'max-h-0'
                            }`}
                          >
                            {item.children.map((child) => (
                              <Link
                                key={child.name}
                                to={child.path || '#'}
                                onClick={closeSidebar}
                                className={`block pl-11 pr-3 py-2 text-[14px] rounded-xl transition-colors no-underline ${
                                  isActive(child.path)
                                    ? 'bg-primary/10 text-primary font-medium'
                                    : 'text-foreground/70 hover:bg-default/40 hover:text-foreground'
                                }`}
                              >
                                {child.name}
                              </Link>
                            ))}
                          </div>
                        </>
                      ) : (
                        <Link
                          to={item.path || '#'}
                          onClick={closeSidebar}
                          className={`flex items-center gap-3 px-3 py-2.5 text-[14px] rounded-xl transition-colors no-underline ${
                            active
                              ? 'bg-primary/10 text-primary font-medium'
                              : 'text-foreground/70 hover:bg-default/40 hover:text-foreground'
                          }`}
                        >
                          {Icon && <Icon size={18} color="currentColor" />}
                          <span>{item.name}</span>
                        </Link>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Logout */}
        <div className="px-3 py-4">
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-2.5 text-sm text-danger rounded-xl hover:bg-danger/10 transition-colors bg-transparent border-0 cursor-pointer"
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
            <span>Logout</span>
          </button>
        </div>
      </aside>
    </>
  );
}
