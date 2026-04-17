import { registerAs } from '@nestjs/config';
import { IsBoolean, IsOptional, IsString } from 'class-validator';
import { validateConfig } from '@shared/utils';

class LoggerEnvironmentVariablesValidator {
  @IsString()
  @IsOptional()
  LOG_LEVEL?: string;

  @IsBoolean()
  @IsOptional()
  LOG_PRETTY?: boolean;
}

export default registerAs('logger', () => {
  validateConfig(process.env, LoggerEnvironmentVariablesValidator);

  return {
    level: process.env.LOG_LEVEL ?? 'info',
    pretty: process.env.LOG_PRETTY === 'true',
  };
});
