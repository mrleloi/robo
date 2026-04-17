import { createConfigTestSetup } from '@test/helpers/config-test-utils';

describe('sus8 config', () => {
  const { setupEnv, restoreEnv, loadConfig, loadConfigWithMockValidate } =
    createConfigTestSetup('@infrastructure/config/sus8/sus8.config');

  beforeEach(() => setupEnv());
  afterAll(() => restoreEnv());

  it('should call validateConfig with process.env', async () => {
    const mockValidateConfig = await loadConfigWithMockValidate();

    expect(mockValidateConfig).toHaveBeenCalledWith(
      process.env,
      expect.any(Function),
    );
  });

  it('should return correct config when all env vars are set', async () => {
    process.env.SUS8_REDSHIFT_HOST = 'my-host';
    process.env.SUS8_REDSHIFT_PORT = '5440';
    process.env.SUS8_REDSHIFT_DATABASE = 'mydb';
    process.env.SUS8_REDSHIFT_USER = 'admin';
    process.env.SUS8_REDSHIFT_PASSWORD = 'secret'; // NOSONAR
    process.env.SUS8_REDSHIFT_SCHEMA = 'my_schema';
    process.env.SUS8_REDSHIFT_SSL = 'true';
    process.env.SUS8_SYNC_CRON = '0 */5 * * * *';
    process.env.SUS8_SYNC_ENABLED = 'true';
    process.env.SUS8_DEFAULT_PASSWORD = 'default-pw'; // NOSONAR

    const config = await loadConfig();

    expect(config).toEqual({
      redshift: {
        host: 'my-host',
        port: 5440,
        database: 'mydb',
        user: 'admin',
        password: 'secret', // NOSONAR
        schema: 'my_schema',
        ssl: true,
      },
      syncCron: '0 */5 * * * *',
      syncEnabled: true,
      syncChunkSize: 1000,
      defaultPassword: 'default-pw', // NOSONAR
    });
  });

  it('should return default values when env vars are missing', async () => {
    const config = await loadConfig();

    expect(config).toEqual({
      redshift: {
        host: '',
        port: 5439,
        database: 'dev',
        user: '',
        password: '',
        schema: 'utrade_robo',
        ssl: true,
      },
      syncCron: '0 0 2 * * *',
      syncEnabled: false,
      syncChunkSize: 1000,
      defaultPassword: '',
    });
  });

  it('should set ssl to false when SUS8_REDSHIFT_SSL is "false"', async () => {
    process.env.SUS8_REDSHIFT_SSL = 'false';

    const config = await loadConfig();

    expect(config.redshift.ssl).toBe(false);
  });

  it('should set syncEnabled to false when SUS8_SYNC_ENABLED is not "true"', async () => {
    process.env.SUS8_SYNC_ENABLED = 'false';

    const config = await loadConfig();

    expect(config.syncEnabled).toBe(false);
  });

  it('should parse SUS8_REDSHIFT_PORT as integer', async () => {
    process.env.SUS8_REDSHIFT_PORT = '9999';

    const config = await loadConfig();

    expect(config.redshift.port).toBe(9999);
  });
});
