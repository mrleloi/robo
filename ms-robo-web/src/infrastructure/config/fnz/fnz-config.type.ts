export type FnzConfig = {
  authUrl: string;
  resourceUrl: string;
  clientId: string;
  clientSecret: string;
  scope: string;
  /** Timeout in ms for HTTP calls to FNZ */
  timeout: number;
  /** Whether to use mock adapter instead of real FNZ */
  useMock: boolean;
  /** Cron expression for order status polling */
  orderStatusPollCron: string;
  /** Whether order status polling is enabled */
  orderStatusPollEnabled: boolean;
};
