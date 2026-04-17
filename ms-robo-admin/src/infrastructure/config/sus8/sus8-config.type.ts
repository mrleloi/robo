export type Sus8Config = {
  redshift: {
    host: string;
    port: number;
    database: string;
    user: string;
    password: string;
    schema: string;
    ssl: boolean;
  };
  syncCron: string;
  syncEnabled: boolean;
  syncChunkSize: number;
  defaultPassword: string;
};
