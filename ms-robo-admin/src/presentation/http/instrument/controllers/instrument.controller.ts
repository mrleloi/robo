import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  NotFoundException,
  Param,
  Patch,
  Post,
  Query,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import {
  ApiBearerAuth,
  ApiConsumes,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiProduces,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import type { Response } from 'express';
import { parseUploadedFile } from '@shared/utils';
import { PermissionGuard } from '@presentation/http/shared/guards/permission.guard';
import { RequirePermission } from '@presentation/http/shared/decorators/require-permission.decorator';
import { Permissions } from '@shared/constants/permissions';

// Commands
import { CreateInstrumentCommand } from '@core/application/instrument/commands/create-instrument/create-instrument.command';
import { UpdateInstrumentCommand } from '@core/application/instrument/commands/update-instrument/update-instrument.command';
import { DeleteInstrumentCommand } from '@core/application/instrument/commands/delete-instrument/delete-instrument.command';
import { BulkImportInstrumentsCommand } from '@core/application/instrument/commands/bulk-import-instruments/bulk-import-instruments.command';

// Queries
import { GetInstrumentQuery } from '@core/application/instrument/queries/get-instrument/get-instrument.query';
import { GetInstrumentsQuery } from '@core/application/instrument/queries/get-instruments/get-instruments.query';
import { ExportInstrumentsQuery } from '@core/application/instrument/queries/export-instruments/export-instruments.query';

// DTOs
import {
  CreateInstrumentDto,
  UpdateInstrumentDto,
  QueryInstrumentsDto,
  InstrumentResponseDto,
  PaginatedInstrumentResponseDto,
  BulkImportInstrumentsDto,
  BulkImportResultDto,
} from '../dto';

// Types
import type { InstrumentEntity } from '@persistence/entities';
import type { GetInstrumentsResult } from '@core/application/instrument/queries/get-instruments/get-instruments.result';
import type { BulkImportInstrumentsResult } from '@core/application/instrument/commands/bulk-import-instruments/bulk-import-instruments.result';
import type { ExportInstrumentsResult } from '@core/application/instrument/queries/export-instruments/export-instruments.result';

@ApiTags('Instruments')
@ApiBearerAuth()
@ApiUnauthorizedResponse({
  description: 'Unauthorized - Invalid or missing token',
})
@ApiForbiddenResponse({ description: 'Forbidden - Insufficient permissions' })
@UseGuards(PermissionGuard)
@Controller({
  path: 'instruments',
  version: '1',
})
export class InstrumentController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
  ) {}

  private getInstrumentOptionalFields(
    dto: CreateInstrumentDto | UpdateInstrumentDto,
  ) {
    return [
      dto.ticker,
      dto.isin,
      dto.currency,
      dto.size,
      dto.expiryDate ? new Date(dto.expiryDate) : undefined,
      dto.assetClass,
      dto.market,
      dto.productClass,
      dto.productType,
      dto.sector,
      dto.riskLevel,
      dto.status,
    ] as const;
  }

  @ApiOperation({
    summary: 'Create a new instrument',
    description: 'Create a new financial instrument with auto-generated ID',
  })
  @ApiCreatedResponse({
    type: InstrumentResponseDto,
    description: 'The created instrument',
  })
  @RequirePermission(Permissions.INSTRUMENTS_CREATE)
  @Post()
  @HttpCode(HttpStatus.CREATED)
  async createInstrument(
    @Body() dto: CreateInstrumentDto,
  ): Promise<InstrumentResponseDto> {
    const instrument: InstrumentEntity = await this.commandBus.execute(
      new CreateInstrumentCommand(
        dto.shortName,
        dto.name,
        ...this.getInstrumentOptionalFields(dto),
      ),
    );

    return InstrumentResponseDto.fromEntity(instrument);
  }

  @ApiOperation({
    summary: 'Get all instruments',
    description: 'List all instruments with pagination, filtering, and sorting',
  })
  @ApiOkResponse({
    type: PaginatedInstrumentResponseDto,
    description: 'Paginated list of instruments',
  })
  @RequirePermission(Permissions.INSTRUMENTS_READ)
  @Get()
  async getInstruments(
    @Query() query: QueryInstrumentsDto,
  ): Promise<PaginatedInstrumentResponseDto> {
    const result: GetInstrumentsResult = await this.queryBus.execute(
      new GetInstrumentsQuery(
        { page: query.page ?? 1, limit: query.limit ?? 10 },
        {
          assetClass: query.assetClass,
          market: query.market,
          status: query.status,
          search: query.search,
        },
        query.orderBy
          ? { orderBy: query.orderBy, order: query.order ?? 'DESC' }
          : null,
      ),
    );

    return {
      data: result.data.map(InstrumentResponseDto.fromEntity),
      total: result.total,
      page: result.page,
      limit: result.limit,
      totalPages: result.totalPages,
    };
  }

  @ApiOperation({
    summary: 'Export instruments',
    description: 'Export instruments to CSV or JSON format',
  })
  @ApiProduces('text/csv', 'application/json')
  @ApiOkResponse({ description: 'Instruments exported successfully' })
  @RequirePermission(Permissions.INSTRUMENTS_MANAGE)
  @Get('export')
  async exportInstruments(
    @Query() filterQuery: QueryInstrumentsDto,
    @Res() res: Response,
  ): Promise<void> {
    const format = filterQuery.format ?? 'csv';
    const result: ExportInstrumentsResult = await this.queryBus.execute(
      new ExportInstrumentsQuery(format, {
        assetClass: filterQuery.assetClass,
        market: filterQuery.market,
        status: filterQuery.status,
        search: filterQuery.search,
      }),
    );

    res.setHeader('Content-Type', result.contentType);
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${result.filename}"`,
    );
    res.send(result.data);
  }

  @ApiOperation({
    summary: 'Get instrument by ID',
    description: 'Retrieve a single instrument by its ID',
  })
  @ApiOkResponse({
    type: InstrumentResponseDto,
    description: 'The instrument',
  })
  @ApiNotFoundResponse({ description: 'Instrument not found' })
  @RequirePermission(Permissions.INSTRUMENTS_READ)
  @Get(':id')
  async getInstrument(@Param('id') id: string): Promise<InstrumentResponseDto> {
    const instrument: InstrumentEntity | null = await this.queryBus.execute(
      new GetInstrumentQuery(id),
    );

    if (!instrument) {
      throw new NotFoundException(`Instrument with ID ${id} not found`);
    }

    return InstrumentResponseDto.fromEntity(instrument);
  }

  @ApiOperation({
    summary: 'Update an instrument',
    description: 'Update an existing instrument by ID',
  })
  @ApiOkResponse({
    type: InstrumentResponseDto,
    description: 'The updated instrument',
  })
  @ApiNotFoundResponse({ description: 'Instrument not found' })
  @RequirePermission(Permissions.INSTRUMENTS_UPDATE)
  @Patch(':id')
  async updateInstrument(
    @Param('id') id: string,
    @Body() dto: UpdateInstrumentDto,
  ): Promise<InstrumentResponseDto> {
    const instrument: InstrumentEntity = await this.commandBus.execute(
      new UpdateInstrumentCommand(
        id,
        dto.shortName,
        dto.name,
        ...this.getInstrumentOptionalFields(dto),
      ),
    );

    return InstrumentResponseDto.fromEntity(instrument);
  }

  @ApiOperation({
    summary: 'Delete an instrument',
    description: 'Soft delete an instrument by ID',
  })
  @ApiNoContentResponse({ description: 'Instrument deleted successfully' })
  @ApiNotFoundResponse({ description: 'Instrument not found' })
  @RequirePermission(Permissions.INSTRUMENTS_DELETE)
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async deleteInstrument(@Param('id') id: string): Promise<void> {
    await this.commandBus.execute(new DeleteInstrumentCommand(id));
  }

  @ApiOperation({
    summary: 'Bulk import instruments',
    description:
      'Import multiple instruments from a CSV or JSON file. Supports "create" mode (new instruments only) and "upsert" mode (create or update by ticker/isin).',
  })
  @ApiConsumes('multipart/form-data')
  @ApiOkResponse({
    type: BulkImportResultDto,
    description: 'Import result with success and error counts',
  })
  @RequirePermission(Permissions.INSTRUMENTS_MANAGE)
  @UseInterceptors(FileInterceptor('file'))
  @Post('import')
  async bulkImport(
    @UploadedFile() file: Express.Multer.File,
    @Body() dto: BulkImportInstrumentsDto,
  ): Promise<BulkImportResultDto> {
    const instruments = this.parseFile(file);

    const result: BulkImportInstrumentsResult = await this.commandBus.execute(
      new BulkImportInstrumentsCommand(instruments, dto.mode ?? 'create'),
    );

    return {
      total: result.total,
      created: result.created,
      updated: result.updated,
      failed: result.failed,
      errors: result.errors,
    };
  }

  private parseFile(file: Express.Multer.File): Array<{
    shortName: string;
    name: string;
    ticker?: string;
    isin?: string;
    currency?: string;
    size?: number;
    expiryDate?: string;
    assetClass?: string;
    market?: string;
    productClass?: string;
    productType?: string;
    sector?: string;
    riskLevel?: string;
    status?: string;
  }> {
    return parseUploadedFile(file, (header, value) =>
      header === 'size' ? parseInt(value, 10) : value,
    );
  }
}
