import { Module } from '@nestjs/common';
import { FilesController } from '@presentation/http/files/controllers/files.controller';

@Module({
  controllers: [FilesController],
})
export class FilesModule {}
