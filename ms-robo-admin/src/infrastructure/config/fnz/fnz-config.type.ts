export type FnzConfig = {
  authUrl: string;
  resourceUrl: string;
  clientId: string;
  clientSecret: string;
  scope: string;
  timeout: number;
  useMock: boolean;
  orderStatusPollCron: string;
  orderStatusPollEnabled: boolean;
};
