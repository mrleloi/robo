export type HoldingsConfig = {
  priceUpdate: {
    enabled: boolean;
    cron: string;
  };
  fxUpdate: {
    enabled: boolean;
    cron: string;
  };
  corporateActions: {
    cron: string;
  };
  externalSources: {
    ecbFxApiUrl: string;
    priceDataSource: string;
    alphaVantageApiKey?: string;
  };
  export: {
    maxRecords: number;
    tempDir: string;
  };
};
