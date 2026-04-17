import { useAuthStore } from '@/store/useAuthStore';
import { useClientStore } from '@/store/useClientStore';
import { useSidebarStore } from '@/store/useSidebarStore';
import { useLocation } from 'react-router';

import ClientSelector from '@/components/ClientSelector';

import { MenuIcon } from '@/assets/icons/MenuIcon';
import defaultUserImage from '@/assets/images/default-user-image.png';

const TR_ROLE = 'trading-representative';

function buildBreadcrumb(pathname: string): string[] {
  const segments = pathname.split('/').filter(Boolean);
  if (segments.length === 0) return ['Dashboard'];
  return segments.map((seg) =>
    seg
      .replace(/-/g, ' ')
      .replace(/_/g, ' ')
      .replace(/\b\w/g, (c) => c.toUpperCase()),
  );
}

export default function Header() {
  const { user } = useAuthStore();
  const { selectedClient } = useClientStore();
  const { toggleSidebar, isDesktopOpen, toggleDesktopSidebar } = useSidebarStore();
  const location = useLocation();

  const breadcrumbs = buildBreadcrumb(location.pathname);
  const isTr = user?.role === TR_ROLE;

  const displayName =
    user?.firstName && user?.lastName
      ? `${user.firstName} ${user.lastName}`
      : (user?.username ?? 'User');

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
          <MenuIcon size={22} />
        </button>

        {/* Breadcrumb */}
        <nav className="hidden lg:flex items-center gap-1.5 text-sm">
          {breadcrumbs.map((crumb, index) => (
            <span key={crumb + index} className="flex items-center gap-1.5">
              {index > 0 && <span className="text-foreground/30">/</span>}
              <span
                className={
                  index === breadcrumbs.length - 1
                    ? 'font-semibold text-foreground'
                    : 'text-foreground/50'
                }
              >
                {crumb}
              </span>
            </span>
          ))}
        </nav>
      </div>

      {/* Right: Client selector + Search + Notifications + User */}
      <div className="flex items-center gap-2">
        {/* TR: Viewing as indicator */}
        {isTr && selectedClient && (
          <div className="hidden md:flex items-center gap-1.5 px-3 py-1 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-700">
            <svg
              width="12"
              height="12"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
              <circle cx="12" cy="12" r="3" />
            </svg>
            <span>
              Viewing as <strong>{selectedClient.clientName}</strong>
            </span>
          </div>
        )}

        {/* TR: Client selector */}
        {isTr && <ClientSelector />}

        <div className="flex items-center gap-2.5 ml-1">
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
