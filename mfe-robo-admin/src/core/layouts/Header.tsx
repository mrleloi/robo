import { Breadcrumbs } from '@heroui/react';
import { Menu } from 'lucide-react';
import { useLocation } from 'react-router';

import defaultUserImage from '../../assets/images/default-user-image.png';
import { useAuthStore } from '../auth/store/useAuthStore';
import { useSidebarStore } from './useSidebarStore';

interface BreadcrumbEntry {
  label: string;
  key: string;
}

function buildBreadcrumb(pathname: string): BreadcrumbEntry[] {
  const segments = pathname.split('/').filter(Boolean);
  if (segments.length === 0) return [{ label: 'Dashboard', key: 'dashboard' }];
  return segments.map((seg) => ({
    label: seg
      .replace(/-/g, ' ')
      .replace(/_/g, ' ')
      .replace(/\b\w/g, (c) => c.toUpperCase()),
    key: seg,
  }));
}

export default function Header() {
  const { user } = useAuthStore();
  const { toggleSidebar, isDesktopOpen, toggleDesktopSidebar } = useSidebarStore();
  const location = useLocation();

  const breadcrumbs = buildBreadcrumb(location.pathname);

  const displayName =
    [user?.firstName, user?.lastName].filter(Boolean).join(' ') ?? user?.username ?? 'Admin';

  return (
    <header className="flex items-center justify-between gap-4 px-5 py-3 bg-surface rounded-2xl">
      {/* Left: Mobile hamburger + Breadcrumb */}
      <div className="flex items-center gap-3">
        <button
          onClick={() => {
            if (window.innerWidth >= 1024) {
              toggleDesktopSidebar();
            } else {
              toggleSidebar();
            }
          }}
          className={`${isDesktopOpen ? 'lg:hidden' : ''} flex items-center justify-center w-10 h-10 rounded-xl hover:bg-default/50 transition-colors cursor-pointer`}
          aria-label="Toggle menu"
        >
          <Menu size={22} />
        </button>

        {/* Breadcrumb */}
        <Breadcrumbs className="hidden lg:flex">
          {breadcrumbs.map((crumb, index) => (
            <Breadcrumbs.Item
              key={crumb.key}
              className={
                index === breadcrumbs.length - 1
                  ? 'font-semibold text-foreground'
                  : 'text-foreground/50'
              }
            >
              {crumb.label}
            </Breadcrumbs.Item>
          ))}
        </Breadcrumbs>
      </div>

      {/* Right: User */}
      <div className="flex items-center gap-2">
        <div className="flex items-center gap-2.5">
          <img
            src={defaultUserImage}
            alt="User Avatar"
            className="w-8 h-8 rounded-full object-cover ring-2 ring-primary/20"
          />
          <span className="hidden md:inline text-sm font-medium text-foreground">
            {displayName}
          </span>
        </div>
      </div>
    </header>
  );
}
