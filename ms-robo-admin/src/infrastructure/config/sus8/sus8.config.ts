import { registerAs } from '@nestjs/config';
import { IsBoolean, IsInt, IsOptional, IsString, Min } from 'class-validator';
import { Sus8Config } from './sus8-config.type';
import validateConfig from '@shared/utils/validate-config';

class EnvironmentVariablesValidator {
  @IsString()
  @IsOptional()
  SUS8_REDSHIFT_HOST: string;

  @IsInt()
  @Min(1)
  @IsOptional()
  SUS8_REDSHIFT_PORT: number;

  @IsString()
  @IsOptional()
  SUS8_REDSHIFT_DATABASE: string;

  @IsString()
  @IsOptional()
  SUS8_REDSHIFT_USER: string;

  @IsString()
  @IsOptional()
  SUS8_REDSHIFT_PASSWORD: string;

  @IsString()
  @IsOptional()
  SUS8_REDSHIFT_SCHEMA: string;

  @IsBoolean()
  @IsOptional()
  SUS8_REDSHIFT_SSL: boolean;

  @IsString()
  @IsOptional()
  SUS8_SYNC_CRON: string;

  @IsBoolean()
  @IsOptional()
  SUS8_SYNC_ENABLED: boolean;

  @IsInt()
  @Min(1)
  @IsOptional()
  SUS8_SYNC_CHUNK_SIZE: number;

  @IsString()
  SUS8_DEFAULT_PASSWORD: string;
}

export default registerAs<Sus8Config>('sus8', () => {
  validateConfig(process.env, EnvironmentVariablesValidator);

  return {
    redshift: {
      host: process.env.SUS8_REDSHIFT_HOST ?? '',
      port: parseInt(process.env.SUS8_REDSHIFT_PORT ?? '5439', 10),
      database: process.env.SUS8_REDSHIFT_DATABASE ?? 'dev',
      user: process.env.SUS8_REDSHIFT_USER ?? '',
      password: process.env.SUS8_REDSHIFT_PASSWORD ?? '',
      schema: process.env.SUS8_REDSHIFT_SCHEMA ?? 'utrade_robo',
      ssl: process.env.SUS8_REDSHIFT_SSL !== 'false',
    },
    syncCron: process.env.SUS8_SYNC_CRON ?? '0 0 2 * * *',
    syncEnabled: process.env.SUS8_SYNC_ENABLED === 'true',
    syncChunkSize: parseInt(process.env.SUS8_SYNC_CHUNK_SIZE ?? '1000', 10),
    defaultPassword: process.env.SUS8_DEFAULT_PASSWORD ?? '',
  };
});
