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
  UseGuards,
} from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { PermissionGuard } from '@presentation/http/shared/guards/permission.guard';
import { RequirePermission } from '@presentation/http/shared/decorators/require-permission.decorator';
import { Permissions } from '@shared/constants/permissions';

// Commands
import { CreateTemplateCommand } from '@core/application/portfolio-template/commands/create-template/create-template.command';
import { UpdateTemplateCommand } from '@core/application/portfolio-template/commands/update-template/update-template.command';
import { DeleteTemplateCommand } from '@core/application/portfolio-template/commands/delete-template/delete-template.command';
import { CopyTemplateCommand } from '@core/application/portfolio-template/commands/copy-template/copy-template.command';

// Queries
import { GetTemplatesQuery } from '@core/application/portfolio-template/queries/get-templates/get-templates.query';
import { GetTemplateQuery } from '@core/application/portfolio-template/queries/get-template/get-template.query';

// DTOs
import {
  CreatePortfolioTemplateDto,
  UpdatePortfolioTemplateDto,
  CopyPortfolioTemplateDto,
  QueryPortfolioTemplatesDto,
  PortfolioTemplateResponseDto,
  PaginatedPortfolioTemplateResponseDto,
} from '../dto';

// Types
import type { PortfolioTemplateWithDetails } from '@core/application/portfolio-template/ports';
import type { GetTemplatesResult } from '@core/application/portfolio-template/queries/get-templates/get-templates.result';

@ApiTags('Portfolio Templates')
@ApiBearerAuth()
@ApiUnauthorizedResponse({
  description: 'Unauthorized - Invalid or missing token',
})
@ApiForbiddenResponse({ description: 'Forbidden - Insufficient permissions' })
@UseGuards(PermissionGuard)
@Controller({
  path: 'portfolio-templates',
  version: '1',
})
export class PortfolioTemplateController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
  ) {}

  @ApiOperation({
    summary: 'Create a new portfolio template',
    description:
      'Create a new portfolio template with asset allocation details. Total weightage must equal 100%.',
  })
  @ApiCreatedResponse({
    type: PortfolioTemplateResponseDto,
    description: 'The created portfolio template',
  })
  @RequirePermission(Permissions.PORTFOLIO_TEMPLATES_CREATE)
  @Post()
  @HttpCode(HttpStatus.CREATED)
  async createTemplate(
    @Body() dto: CreatePortfolioTemplateDto,
  ): Promise<PortfolioTemplateResponseDto> {
    const template: PortfolioTemplateWithDetails =
      await this.commandBus.execute(
        new CreateTemplateCommand(
          dto.name,
          dto.companyId,
          dto.riskLevel,
          dto.details,
          dto.description,
        ),
      );

    return PortfolioTemplateResponseDto.fromResultWithDetails(template);
  }

  @ApiOperation({
    summary: 'Get all portfolio templates',
    description:
      'List all portfolio templates with pagination, filtering, and sorting',
  })
  @ApiOkResponse({
    type: PaginatedPortfolioTemplateResponseDto,
    description: 'Paginated list of portfolio templates',
  })
  @RequirePermission(Permissions.PORTFOLIO_TEMPLATES_READ)
  @Get()
  async getTemplates(
    @Query() query: QueryPortfolioTemplatesDto,
  ): Promise<PaginatedPortfolioTemplateResponseDto> {
    const result: GetTemplatesResult = await this.queryBus.execute(
      new GetTemplatesQuery(
        query.page ?? 1,
        query.limit ?? 10,
        {
          companyId: query.companyId,
          riskLevel: query.riskLevel,
          search: query.search,
        },
        query.orderBy
          ? { orderBy: query.orderBy, order: query.order ?? 'DESC' }
          : null,
      ),
    );

    return {
      data: result.data.map(PortfolioTemplateResponseDto.fromResult),
      total: result.total,
      page: result.page,
      limit: result.limit,
      totalPages: result.totalPages,
    };
  }

  @ApiOperation({
    summary: 'Get portfolio template by ID',
    description: 'Retrieve a single portfolio template with full details',
  })
  @ApiOkResponse({
    type: PortfolioTemplateResponseDto,
    description: 'The portfolio template with details',
  })
  @ApiNotFoundResponse({ description: 'Portfolio template not found' })
  @RequirePermission(Permissions.PORTFOLIO_TEMPLATES_READ)
  @Get(':id')
  async getTemplate(
    @Param('id') id: string,
  ): Promise<PortfolioTemplateResponseDto> {
    const template: PortfolioTemplateWithDetails | null =
      await this.queryBus.execute(new GetTemplateQuery(id));

    if (!template) {
      throw new NotFoundException(`Portfolio template with ID ${id} not found`);
    }

    return PortfolioTemplateResponseDto.fromResultWithDetails(template);
  }

  @ApiOperation({
    summary: 'Update a portfolio template',
    description:
      'Update an existing portfolio template. If details are provided, they replace all existing details.',
  })
  @ApiOkResponse({
    type: PortfolioTemplateResponseDto,
    description: 'The updated portfolio template',
  })
  @ApiNotFoundResponse({ description: 'Portfolio template not found' })
  @RequirePermission(Permissions.PORTFOLIO_TEMPLATES_UPDATE)
  @Patch(':id')
  async updateTemplate(
    @Param('id') id: string,
    @Body() dto: UpdatePortfolioTemplateDto,
  ): Promise<PortfolioTemplateResponseDto> {
    const template: PortfolioTemplateWithDetails =
      await this.commandBus.execute(
        new UpdateTemplateCommand(
          id,
          dto.name,
          dto.description,
          dto.riskLevel,
          dto.details,
        ),
      );

    return PortfolioTemplateResponseDto.fromResultWithDetails(template);
  }

  @ApiOperation({
    summary: 'Delete a portfolio template',
    description: 'Soft delete a portfolio template by ID',
  })
  @ApiNoContentResponse({
    description: 'Portfolio template deleted successfully',
  })
  @ApiNotFoundResponse({ description: 'Portfolio template not found' })
  @RequirePermission(Permissions.PORTFOLIO_TEMPLATES_DELETE)
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async deleteTemplate(@Param('id') id: string): Promise<void> {
    await this.commandBus.execute(new DeleteTemplateCommand(id));
  }

  @ApiOperation({
    summary: 'Copy a portfolio template',
    description:
      'Create a new portfolio template by copying an existing one with a new name',
  })
  @ApiCreatedResponse({
    type: PortfolioTemplateResponseDto,
    description: 'The copied portfolio template',
  })
  @ApiNotFoundResponse({ description: 'Source portfolio template not found' })
  @RequirePermission(Permissions.PORTFOLIO_TEMPLATES_CREATE)
  @Post(':id/copy')
  @HttpCode(HttpStatus.CREATED)
  async copyTemplate(
    @Param('id') id: string,
    @Body() dto: CopyPortfolioTemplateDto,
  ): Promise<PortfolioTemplateResponseDto> {
    const template: PortfolioTemplateWithDetails =
      await this.commandBus.execute(
        new CopyTemplateCommand(id, dto.name, dto.description),
      );

    return PortfolioTemplateResponseDto.fromResultWithDetails(template);
  }
}
