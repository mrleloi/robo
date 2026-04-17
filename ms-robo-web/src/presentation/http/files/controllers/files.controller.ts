import {
  Controller,
  Get,
  Param,
  Res,
  NotFoundException,
  StreamableFile,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiParam, ApiResponse } from '@nestjs/swagger';
import { Response } from 'express';
import { Public } from '@presentation/http/shared/decorators';
import { FileAttachmentRepository } from '@persistence/repositories/abstracts/file-attachment.repository';

@ApiTags('Files')
@Controller({ path: 'files', version: '1' })
export class FilesController {
  constructor(
    private readonly fileAttachmentRepository: FileAttachmentRepository,
  ) {}

  @Get('*key')
  @Public()
  @ApiOperation({ summary: 'Download a file by key (for database storage)' })
  @ApiParam({ name: 'key', description: 'File key (including folder path)' })
  @ApiResponse({ status: 200, description: 'File content' })
  @ApiResponse({ status: 404, description: 'File not found' })
  async downloadFile(
    @Param('key') key: string,
    @Res({ passthrough: true }) res: Response,
  ): Promise<StreamableFile> {
    const attachment = await this.fileAttachmentRepository.findByKey(key);

    if (!attachment) {
      throw new NotFoundException(`File not found: ${key}`);
    }

    const buffer = Buffer.from(attachment.data, 'base64');

    res.set({
      'Content-Type': attachment.mimeType,
      'Content-Disposition': `attachment; filename="${encodeURIComponent(attachment.fileName)}"`,
      'Content-Length': buffer.length,
    });

    return new StreamableFile(buffer);
  }
}
