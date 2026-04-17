import { Global, Module } from '@nestjs/common';
import { FILE_STORAGE_PORT } from '@shared/constants/injection-tokens';
import { DatabaseStorageAdapter } from '@infrastructure/external/database-storage/database-storage.adapter';

@Global()
@Module({
  providers: [
    DatabaseStorageAdapter,
    {
      provide: FILE_STORAGE_PORT,
      useExisting: DatabaseStorageAdapter,
    },
  ],
  exports: [FILE_STORAGE_PORT],
})
export class StorageModule {}
