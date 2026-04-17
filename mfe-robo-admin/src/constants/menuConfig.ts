export interface MenuItem {
  label: string;
  path: string;
  icon: string;
  permission: string | null;
}

export interface MenuSection {
  label: string;
  items: MenuItem[];
}

export const menuConfig: MenuSection[] = [
  {
    label: 'MAIN',
    items: [{ label: 'Dashboard', path: '/dashboard', icon: 'LayoutDashboard', permission: null }],
  },
  {
    label: 'CLIENT MANAGEMENT',
    items: [{ label: 'Clients', path: '/clients', icon: 'Users', permission: 'clients:read' }],
  },
  {
    label: 'INVESTMENT',
    items: [
      {
        label: 'Portfolio Templates',
        path: '/portfolio-templates',
        icon: 'PieChart',
        permission: 'portfolio-templates:read',
      },
      {
        label: 'User Portfolios',
        path: '/user-portfolios',
        icon: 'Briefcase',
        permission: 'portfolios:read',
      },
      {
        label: 'Instruments',
        path: '/instruments',
        icon: 'BarChart3',
        permission: 'instruments:read',
      },
    ],
  },
  {
    label: 'OPERATIONS',
    items: [
      {
        label: 'Portfolio Requests',
        path: '/portfolio-requests',
        icon: 'FileText',
        permission: 'portfolio-requests:read',
      },
      {
        label: 'Withdrawal Requests',
        path: '/withdrawal-requests',
        icon: 'ArrowDownToLine',
        permission: 'withdraw-requests:read',
      },
      {
        label: 'Funding Requests',
        path: '/funding-requests',
        icon: 'ArrowUpToLine',
        permission: 'funding-requests:read',
      },
    ],
  },
  // {
  //   label: 'DATA & REPORTS',
  //   items: [
  //     {
  //       label: 'Questionnaires',
  //       path: '/questionnaires',
  //       icon: 'ClipboardList',
  //       permission: 'questionnaires:read',
  //     },
  //     { label: 'Holdings', path: '/holdings', icon: 'Database', permission: 'holdings:read' },
  //   ],
  // },
  {
    label: 'ADMINISTRATION',
    items: [
      {
        label: 'User Management',
        path: '/user-management',
        icon: 'UserCog',
        permission: 'users:read',
      },
      {
        label: 'System Settings',
        path: '/system-settings',
        icon: 'Settings',
        permission: 'settings:read',
      },
    ],
  },
];
