import { registerAs } from '@nestjs/config';
import { StorageConfig } from './storage-config.type';
import { validateConfig } from '@shared/utils';
import { IsInt, IsOptional, Min } from 'class-validator';

class EnvironmentVariablesValidator {
  @IsInt()
  @Min(0)
  @IsOptional()
  DATABASE_STORAGE_MAX_SIZE: number;
}

export default registerAs<StorageConfig>('storage', () => {
  validateConfig(process.env, EnvironmentVariablesValidator);

  return {
    databaseMaxFileSize: process.env.DATABASE_STORAGE_MAX_SIZE
      ? parseInt(process.env.DATABASE_STORAGE_MAX_SIZE, 10)
      : 5 * 1024 * 1024, // 5MB default
  };
});
