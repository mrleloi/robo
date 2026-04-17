import { Module } from '@nestjs/common';
import { LoggerModule as PinoLoggerModule } from 'nestjs-pino';
import { ConfigModule, ConfigService } from '@nestjs/config';
import loggerConfig from './logger.config';

@Module({
  imports: [
    ConfigModule.forFeature(loggerConfig),
    PinoLoggerModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const level = configService.get<string>('logger.level', 'info');
        const pretty = configService.get<boolean>('logger.pretty', false);
        const nodeEnv = configService.get<string>('app.nodeEnv', 'development');
        const isDevelopment = nodeEnv === 'development';

        return {
          pinoHttp: {
            level,
            transport:
              pretty || isDevelopment
                ? {
                    target: 'pino-pretty',
                    options: {
                      colorize: true,
                      singleLine: true,
                      translateTime: 'SYS:standard',
                      ignore: 'pid,hostname',
                    },
                  }
                : undefined,
            autoLogging: {
              ignore: (req) => {
                // Ignore health check endpoints
                return req.url?.includes('/health') ?? false;
              },
            },
            customProps: () => ({
              context: 'HTTP',
            }),
            customLogLevel: (_req, res, err) => {
              if (res.statusCode >= 500 || err) {
                return 'error';
              }
              if (res.statusCode >= 400) {
                return 'warn';
              }
              return 'info';
            },
            customSuccessMessage: (req, res) => {
              return `${req.method} ${req.url} ${res.statusCode}`;
            },
            customErrorMessage: (req, res) => {
              return `${req.method} ${req.url} ${res.statusCode}`;
            },
            redact: {
              paths: [
                'req.headers.authorization',
                'req.headers.cookie',
                'req.body.password',
                'req.body.confirmPassword',
                'req.body.oldPassword',
                'req.body.newPassword',
              ],
              censor: '[REDACTED]',
            },
          },
        };
      },
    }),
  ],
  exports: [PinoLoggerModule],
})
export class LoggerModule {}
