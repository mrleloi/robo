/**
 * Config Test Utilities
 * Shared helper for testing registerAs config factory functions that use validateConfig.
 */

/**
 * Creates a reusable config loader and test setup for config modules
 * that follow the registerAs + validateConfig pattern.
 *
 * @param configModulePath - The path alias to the config module (e.g., '@infrastructure/config/sus8/sus8.config')
 */
export function createConfigTestSetup(configModulePath: string) {
  const originalEnv = process.env;

  function setupEnv() {
    jest.resetModules();
    process.env = { ...originalEnv };
  }

  function restoreEnv() {
    process.env = originalEnv;
  }

  async function loadConfig() {
    jest.doMock('@shared/utils/validate-config', () => ({
      __esModule: true,
      default: jest.fn(),
    }));
    const mod = await import(configModulePath);
    return mod.default();
  }

  async function loadConfigWithMockValidate() {
    const mockValidateConfig = jest.fn();
    jest.doMock('@shared/utils/validate-config', () => ({
      __esModule: true,
      default: mockValidateConfig,
    }));
    const mod = await import(configModulePath);
    mod.default();
    return mockValidateConfig;
  }

  return { setupEnv, restoreEnv, loadConfig, loadConfigWithMockValidate };
}
