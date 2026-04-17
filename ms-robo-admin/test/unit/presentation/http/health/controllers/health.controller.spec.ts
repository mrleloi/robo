import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import {
  HealthCheckService,
  HttpHealthIndicator,
  TypeOrmHealthIndicator,
  HealthCheckResult,
  HealthIndicatorResult,
} from '@nestjs/terminus';
import { HealthController } from '@presentation/http/health/controllers/health.controller';
import { Environment } from '@shared/constants';

describe('HealthController', () => {
  let controller: HealthController;
  let healthCheckService: jest.Mocked<HealthCheckService>;
  let httpHealthIndicator: jest.Mocked<HttpHealthIndicator>;
  let typeOrmHealthIndicator: jest.Mocked<TypeOrmHealthIndicator>;
  let configService: jest.Mocked<ConfigService>;

  const mockHealthCheckResult: HealthCheckResult = {
    status: 'ok',
    info: {
      database: { status: 'up' },
    },
    error: {},
    details: {
      database: { status: 'up' },
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [HealthController],
      providers: [
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn(),
          },
        },
        {
          provide: HealthCheckService,
          useValue: {
            check: jest.fn(),
          },
        },
        {
          provide: HttpHealthIndicator,
          useValue: {
            pingCheck: jest.fn(),
          },
        },
        {
          provide: TypeOrmHealthIndicator,
          useValue: {
            pingCheck: jest.fn(),
          },
        },
      ],
    }).compile();

    controller = module.get<HealthController>(HealthController);
    healthCheckService = module.get(HealthCheckService);
    httpHealthIndicator = module.get(HttpHealthIndicator);
    typeOrmHealthIndicator = module.get(TypeOrmHealthIndicator);
    configService = module.get(ConfigService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('check', () => {
    it('should return health check result in production', async () => {
      configService.get.mockReturnValue(Environment.PRODUCTION);
      healthCheckService.check.mockResolvedValue(mockHealthCheckResult);

      const result = await controller.check();

      expect(result).toEqual(mockHealthCheckResult);
      expect(healthCheckService.check).toHaveBeenCalled();
    });

    it('should include api-docs check in development', async () => {
      configService.get
        .mockReturnValueOnce(Environment.DEVELOPMENT) // for nodeEnv
        .mockReturnValueOnce(3000); // for port

      healthCheckService.check.mockResolvedValue(mockHealthCheckResult);

      await controller.check();

      expect(healthCheckService.check).toHaveBeenCalled();
    });

    it('should execute database ping check callback', async () => {
      configService.get.mockReturnValue(Environment.PRODUCTION);

      const dbPingResult: HealthIndicatorResult = {
        database: { status: 'up' },
      };
      typeOrmHealthIndicator.pingCheck.mockResolvedValue(dbPingResult);

      healthCheckService.check.mockImplementation(async (indicators) => {
        // Execute each indicator callback
        for (const indicator of indicators) {
          await indicator();
        }
        return mockHealthCheckResult;
      });

      await controller.check();

      expect(typeOrmHealthIndicator.pingCheck).toHaveBeenCalledWith('database');
    });

    it('should execute http ping check callback in development', async () => {
      configService.get
        .mockReturnValueOnce(Environment.DEVELOPMENT) // for nodeEnv
        .mockReturnValueOnce(3001); // for port

      const apiDocsPingResult: HealthIndicatorResult = {
        'api-docs': { status: 'up' },
      };
      httpHealthIndicator.pingCheck.mockResolvedValue(apiDocsPingResult);

      const dbPingResult: HealthIndicatorResult = {
        database: { status: 'up' },
      };
      typeOrmHealthIndicator.pingCheck.mockResolvedValue(dbPingResult);

      healthCheckService.check.mockImplementation(async (indicators) => {
        // Execute each indicator callback
        for (const indicator of indicators) {
          await indicator();
        }
        return mockHealthCheckResult;
      });

      await controller.check();

      expect(httpHealthIndicator.pingCheck).toHaveBeenCalledWith(
        'api-docs',
        'http://localhost:3001/docs',
      );
      expect(typeOrmHealthIndicator.pingCheck).toHaveBeenCalledWith('database');
    });

    it('should return ok status when all services are healthy', async () => {
      configService.get.mockReturnValue(Environment.PRODUCTION);

      const healthyResult: HealthCheckResult = {
        status: 'ok',
        info: {
          database: { status: 'up' },
        },
        error: {},
        details: {
          database: { status: 'up' },
        },
      };

      healthCheckService.check.mockResolvedValue(healthyResult);

      const result = await controller.check();

      expect(result.status).toBe('ok');
    });

    it('should return error status when database is down', async () => {
      configService.get.mockReturnValue(Environment.PRODUCTION);

      const unhealthyResult: HealthCheckResult = {
        status: 'error',
        info: {},
        error: {
          database: { status: 'down' },
        },
        details: {
          database: { status: 'down' },
        },
      };

      healthCheckService.check.mockResolvedValue(unhealthyResult);

      const result = await controller.check();

      expect(result.status).toBe('error');
    });

    it('should propagate health check errors', async () => {
      configService.get.mockReturnValue(Environment.PRODUCTION);
      healthCheckService.check.mockRejectedValue(
        new Error('Health check failed'),
      );

      await expect(controller.check()).rejects.toThrow('Health check failed');
    });
  });
});
