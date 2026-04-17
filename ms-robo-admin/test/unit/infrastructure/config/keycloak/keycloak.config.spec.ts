import { createConfigTestSetup } from '@test/helpers/config-test-utils';

describe('keycloak config', () => {
  const { setupEnv, restoreEnv, loadConfig, loadConfigWithMockValidate } =
    createConfigTestSetup('@infrastructure/config/keycloak/keycloak.config');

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
    process.env.KEYCLOAK_ADMIN_BASE_URL = 'https://kc.example.com';
    process.env.KEYCLOAK_ADMIN_REALM = 'my-realm';
    process.env.KEYCLOAK_ADMIN_CLIENT_ID = 'admin-cli';
    process.env.KEYCLOAK_ADMIN_CLIENT_SECRET = 'super-secret';
    process.env.KEYCLOAK_ADMIN_TOKEN_ENDPOINT = 'https://kc.example.com/token';

    const config = await loadConfig();

    expect(config).toEqual({
      baseUrl: 'https://kc.example.com',
      realm: 'my-realm',
      clientId: 'admin-cli',
      clientSecret: 'super-secret',
      tokenEndpoint: 'https://kc.example.com/token',
    });
  });

  it('should return empty strings when env vars are missing', async () => {
    const config = await loadConfig();

    expect(config).toEqual({
      baseUrl: '',
      realm: '',
      clientId: '',
      clientSecret: '',
      tokenEndpoint: '',
    });
  });

  it('should use env var values over defaults', async () => {
    process.env.KEYCLOAK_ADMIN_BASE_URL = 'http://localhost:8080';

    const config = await loadConfig();

    expect(config.baseUrl).toBe('http://localhost:8080');
    expect(config.realm).toBe('');
  });
});
