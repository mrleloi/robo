export interface ReportType {
  id: string;
  name: string;
  description: string;
  icon: string;
  category: string;
}

export const REPORT_TYPES: ReportType[] = [
  {
    id: 'client-summary',
    name: 'Client Summary',
    description: 'Overview of all clients with account status',
    icon: 'Users',
    category: 'Client',
  },
  {
    id: 'portfolio-performance',
    name: 'Portfolio Performance',
    description: 'Portfolio returns and benchmarks',
    icon: 'TrendingUp',
    category: 'Investment',
  },
  {
    id: 'holdings-valuation',
    name: 'Holdings Valuation',
    description: 'Current holdings with market values',
    icon: 'BarChart3',
    category: 'Investment',
  },
  {
    id: 'transaction-history',
    name: 'Transaction History',
    description: 'Account movements and transactions',
    icon: 'ArrowLeftRight',
    category: 'Operations',
  },
  {
    id: 'aum-report',
    name: 'AUM Report',
    description: 'Assets under management summary',
    icon: 'PieChart',
    category: 'Management',
  },
];

export interface ReportColumn {
  key: string;
  label: string;
}

export const REPORT_COLUMNS: Record<string, ReportColumn[]> = {
  'client-summary': [
    { key: 'clientName', label: 'Client Name' },
    { key: 'accountCount', label: 'Accounts' },
    { key: 'totalValue', label: 'Total Value' },
    { key: 'status', label: 'Status' },
    { key: 'lastActivity', label: 'Last Activity' },
  ],
  'portfolio-performance': [
    { key: 'portfolioName', label: 'Portfolio' },
    { key: 'returnYtd', label: 'YTD Return' },
    { key: 'return1y', label: '1Y Return' },
    { key: 'benchmark', label: 'Benchmark' },
    { key: 'alpha', label: 'Alpha' },
  ],
  'holdings-valuation': [
    { key: 'instrumentName', label: 'Instrument' },
    { key: 'ticker', label: 'Ticker' },
    { key: 'quantity', label: 'Quantity' },
    { key: 'marketValue', label: 'Market Value' },
    { key: 'weight', label: 'Weight %' },
  ],
  'transaction-history': [
    { key: 'date', label: 'Date' },
    { key: 'account', label: 'Account' },
    { key: 'type', label: 'Type' },
    { key: 'amount', label: 'Amount' },
    { key: 'status', label: 'Status' },
  ],
  'aum-report': [
    { key: 'category', label: 'Category' },
    { key: 'aum', label: 'AUM' },
    { key: 'clientCount', label: 'Clients' },
    { key: 'growth', label: 'Growth' },
    { key: 'period', label: 'Period' },
  ],
};
