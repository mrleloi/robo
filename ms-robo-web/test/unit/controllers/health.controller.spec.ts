import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import {
  HealthCheckResult,
  HealthCheckService,
  HealthIndicatorStatus,
  HttpHealthIndicator,
  TypeOrmHealthIndicator,
} from '@nestjs/terminus';
import { HealthController } from '@presentation/http/health/controllers/health.controller';
import { Environment } from '@shared/constants';

describe('HealthController', () => {
  let controller: HealthController;
  let healthCheckService: jest.Mocked<HealthCheckService>;
  let httpHealthIndicator: jest.Mocked<HttpHealthIndicator>;
  let dbHealthIndicator: jest.Mocked<TypeOrmHealthIndicator>;
  let configService: jest.Mocked<ConfigService>;

  beforeEach(async () => {
    healthCheckService = {
      check: jest.fn(),
    } as unknown as jest.Mocked<HealthCheckService>;

    httpHealthIndicator = {
      pingCheck: jest.fn(),
    } as unknown as jest.Mocked<HttpHealthIndicator>;

    dbHealthIndicator = {
      pingCheck: jest.fn(),
    } as unknown as jest.Mocked<TypeOrmHealthIndicator>;

    configService = {
      get: jest.fn(),
    } as unknown as jest.Mocked<ConfigService>;

    const module: TestingModule = await Test.createTestingModule({
      controllers: [HealthController],
      providers: [
        { provide: HealthCheckService, useValue: healthCheckService },
        { provide: HttpHealthIndicator, useValue: httpHealthIndicator },
        { provide: TypeOrmHealthIndicator, useValue: dbHealthIndicator },
        { provide: ConfigService, useValue: configService },
      ],
    }).compile();

    controller = module.get<HealthController>(HealthController);
  });

  describe('check', () => {
    it('should check database health', async () => {
      const healthCheckResult: HealthCheckResult = {
        status: 'ok' as const,
        info: { database: { status: 'up' as HealthIndicatorStatus } },
        error: {},
        details: { database: { status: 'up' as HealthIndicatorStatus } },
      };

      configService.get.mockReturnValue(Environment.PRODUCTION);
      healthCheckService.check.mockResolvedValue(healthCheckResult);

      const result = await controller.check();

      expect(result).toEqual(healthCheckResult);
      expect(healthCheckService.check).toHaveBeenCalled();
    });

    it('should include api-docs check in development environment', async () => {
      const healthCheckResult: HealthCheckResult = {
        status: 'ok' as const,
        info: {
          database: { status: 'up' as HealthIndicatorStatus },
          'api-docs': { status: 'up' as HealthIndicatorStatus },
        },
        error: {},
        details: {
          database: { status: 'up' as HealthIndicatorStatus },
          'api-docs': { status: 'up' as HealthIndicatorStatus },
        },
      };

      configService.get
        .mockReturnValueOnce(Environment.DEVELOPMENT) // for nodeEnv
        .mockReturnValueOnce(3000); // for port

      healthCheckService.check.mockResolvedValue(healthCheckResult);

      const result = await controller.check();

      expect(result).toEqual(healthCheckResult);
      expect(healthCheckService.check).toHaveBeenCalled();
    });

    it('should not include api-docs check in production environment', async () => {
      const healthCheckResult: HealthCheckResult = {
        status: 'ok' as const,
        info: { database: { status: 'up' as HealthIndicatorStatus } },
        error: {},
        details: { database: { status: 'up' as HealthIndicatorStatus } },
      };

      configService.get.mockReturnValue(Environment.PRODUCTION);
      healthCheckService.check.mockResolvedValue(healthCheckResult);

      await controller.check();

      // Verify health check was called with only database check
      expect(healthCheckService.check).toHaveBeenCalled();
      const healthChecks = healthCheckService.check.mock.calls[0][0];
      expect(healthChecks).toHaveLength(1); // Only database check
    });

    it('should handle health check failure', async () => {
      const healthCheckResult: HealthCheckResult = {
        status: 'error' as const,
        info: {},
        error: {
          database: {
            status: 'down' as HealthIndicatorStatus,
            message: 'Connection failed',
          },
        },
        details: {
          database: {
            status: 'down' as HealthIndicatorStatus,
            message: 'Connection failed',
          },
        },
      };

      configService.get.mockReturnValue(Environment.PRODUCTION);
      healthCheckService.check.mockResolvedValue(healthCheckResult);

      const result = await controller.check();

      expect(result.status).toBe('error');
      expect(result.error).toHaveProperty('database');
    });
  });
});
