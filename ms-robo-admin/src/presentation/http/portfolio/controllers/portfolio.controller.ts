import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Query,
  Request,
  Res,
  UseGuards,
} from '@nestjs/common';
import { Response } from 'express';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import {
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiProduces,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';

// Queries
import { GetMyPortfoliosQuery } from '@core/application/portfolio/queries/get-my-portfolios/get-my-portfolios.query';
import { GetPortfolioByIdQuery } from '@core/application/portfolio/queries/get-portfolio-by-id/get-portfolio-by-id.query';
import { GetAllPortfoliosQuery } from '@core/application/portfolio/queries/get-all-portfolios/get-all-portfolios.query';
import { ExportPortfoliosQuery } from '@core/application/portfolio/queries/export-portfolios/export-portfolios.query';
import { ExportPortfoliosResult } from '@core/application/portfolio/queries/export-portfolios/export-portfolios.result';
import { ExportAllocationsQuery } from '@core/application/portfolio/queries/export-allocations/export-allocations.query';
import { ExportAllocationsResult } from '@core/application/portfolio/queries/export-allocations/export-allocations.result';

// Commands
import { UpdatePortfolioCommand } from '@core/application/portfolio/commands/update-portfolio/update-portfolio.command';
import { DeletePortfolioCommand } from '@core/application/portfolio/commands/delete-portfolio/delete-portfolio.command';

// Ports
import {
  PaginatedPortfolioResult,
  PortfolioWithRequestStatus,
} from '@core/application/portfolio-request/ports';

// Guards & Decorators
import { PermissionGuard } from '@presentation/http/shared/guards/permission.guard';
import { RolesGuard } from '@presentation/http/shared/guards/roles.guard';
import { RequirePermission } from '@presentation/http/shared/decorators/require-permission.decorator';
import { Roles } from '@presentation/http/shared/decorators/roles.decorator';
import { Permissions } from '@shared/constants/permissions';
import { RoleEnum } from '@core/domain/identity/entities/role.enum';

// DTOs
import {
  QueryMyPortfoliosDto,
  QueryAllPortfoliosDto,
  UpdatePortfolioDto,
  PortfolioResponseDto,
  PaginatedPortfolioResponseDto,
} from '../dto';
import { TemplateDetailResponseDto } from '../../portfolio-template/dto/portfolio-template-response.dto';

@ApiTags('Portfolios')
@ApiBearerAuth()
@ApiUnauthorizedResponse({
  description: 'Unauthorized - Invalid or missing token',
})
@Controller({
  path: 'portfolios',
  version: '1',
})
export class PortfolioController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
  ) {}

  @ApiOperation({
    summary: 'Get all portfolios (admin)',
    description:
      'Retrieve all user portfolios with pagination and filters. Requires portfolios:read permission.',
  })
  @ApiOkResponse({
    type: () => PaginatedPortfolioResponseDto,
    description: 'Paginated list of all user portfolios',
  })
  @UseGuards(PermissionGuard)
  @RequirePermission(Permissions.PORTFOLIOS_READ)
  @Get()
  @HttpCode(HttpStatus.OK)
  async getAllPortfolios(
    @Query() query: QueryAllPortfoliosDto,
  ): Promise<PaginatedPortfolioResponseDto> {
    const result: PaginatedPortfolioResult = await this.queryBus.execute(
      new GetAllPortfoliosQuery(
        query.page,
        query.limit,
        query.sortBy,
        query.sortOrder,
        query.search,
        query.riskLevel,
        query.companyId,
        query.status,
        query.userId,
      ),
    );

    return {
      data: result.data.map((item) => this.mapToPortfolioResponse(item)),
      total: result.total,
      page: result.page,
      limit: result.limit,
      totalPages: result.totalPages,
    };
  }

  @ApiOperation({
    summary: 'Get my portfolios',
    description:
      'Retrieve all portfolios belonging to the authenticated user with their latest request status',
  })
  @ApiOkResponse({
    type: () => PaginatedPortfolioResponseDto,
    description: 'Paginated list of portfolios',
  })
  @Get('my-portfolios')
  @HttpCode(HttpStatus.OK)
  async getMyPortfolios(
    @Query() query: QueryMyPortfoliosDto,
    @Request() req: any,
  ): Promise<PaginatedPortfolioResponseDto> {
    const userId = req.user.id;

    const result: PaginatedPortfolioResult = await this.queryBus.execute(
      new GetMyPortfoliosQuery(
        userId,
        query.page,
        query.limit,
        query.sortBy,
        query.sortOrder,
        query.status,
      ),
    );

    return {
      data: result.data.map((item) => this.mapToPortfolioResponse(item)),
      total: result.total,
      page: result.page,
      limit: result.limit,
      totalPages: result.totalPages,
    };
  }

  @ApiOperation({
    summary: 'Export all portfolios to XLSX',
    description:
      'Export all portfolio data as Excel file. Requires reports:export permission.',
  })
  @ApiProduces(
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  )
  @ApiOkResponse({ description: 'XLSX file download' })
  @ApiForbiddenResponse({
    description: 'Missing reports:export permission or disallowed role',
  })
  @UseGuards(PermissionGuard, RolesGuard)
  @RequirePermission(Permissions.REPORTS_EXPORT)
  @Roles(RoleEnum.BackOfficeUser)
  @Get('export')
  @HttpCode(HttpStatus.OK)
  async exportPortfolios(@Res() res: Response): Promise<void> {
    const result: ExportPortfoliosResult = await this.queryBus.execute(
      new ExportPortfoliosQuery(),
    );

    res.set({
      'Content-Type':
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="${result.filename}"`,
    });

    res.send(result.buffer);
  }

  @ApiOperation({
    summary: 'Export holdings & target allocations to XLSX',
    description:
      'Export holdings, cash positions, and target allocations for primary portfolios. Requires reports:export permission.',
  })
  @ApiProduces(
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  )
  @ApiOkResponse({ description: 'XLSX file download' })
  @ApiForbiddenResponse({
    description: 'Missing reports:export permission or disallowed role',
  })
  @UseGuards(PermissionGuard, RolesGuard)
  @RequirePermission(Permissions.REPORTS_EXPORT)
  @Roles(RoleEnum.BackOfficeUser)
  @Get('export-allocations')
  @HttpCode(HttpStatus.OK)
  async exportAllocations(@Res() res: Response): Promise<void> {
    const result: ExportAllocationsResult = await this.queryBus.execute(
      new ExportAllocationsQuery(),
    );

    res.set({
      'Content-Type':
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="${result.filename}"`,
    });

    res.send(result.buffer);
  }

  @ApiOperation({
    summary: 'Get portfolio by ID',
    description: 'Retrieve a specific portfolio by its ID',
  })
  @ApiParam({
    name: 'id',
    example: 'PTF-00000001',
    description: 'The portfolio ID',
  })
  @ApiOkResponse({
    type: () => PortfolioResponseDto,
    description: 'Portfolio details',
  })
  @ApiNotFoundResponse({
    description: 'Portfolio not found',
  })
  @ApiForbiddenResponse({
    description: 'Access denied to portfolio',
  })
  @Get(':id')
  @HttpCode(HttpStatus.OK)
  async getPortfolioById(
    @Param('id') id: string,
    @Request() req: any,
  ): Promise<PortfolioResponseDto> {
    const userId = req.user.id;
    const hasAdminAccess = this.hasPermission(req, Permissions.PORTFOLIOS_READ);

    // Admin users can view any portfolio; regular users only their own
    const result: PortfolioWithRequestStatus = await this.queryBus.execute(
      new GetPortfolioByIdQuery(id, hasAdminAccess ? undefined : userId),
    );

    return this.mapToPortfolioResponse(result);
  }

  @ApiOperation({
    summary: 'Update portfolio',
    description: 'Update portfolio name and/or description',
  })
  @ApiParam({
    name: 'id',
    example: 'PTF-00000001',
    description: 'The portfolio ID',
  })
  @ApiOkResponse({
    type: () => PortfolioResponseDto,
    description: 'Updated portfolio details',
  })
  @ApiNotFoundResponse({
    description: 'Portfolio not found',
  })
  @ApiForbiddenResponse({
    description: 'Access denied to portfolio',
  })
  @Patch(':id')
  @HttpCode(HttpStatus.OK)
  async updatePortfolio(
    @Param('id') id: string,
    @Body() dto: UpdatePortfolioDto,
    @Request() req: any,
  ): Promise<PortfolioResponseDto> {
    const userId = req.user.id;
    const userIp = req.ip;
    const hasAdminAccess = this.hasPermission(
      req,
      Permissions.PORTFOLIOS_UPDATE,
    );

    await this.commandBus.execute(
      new UpdatePortfolioCommand(
        id,
        hasAdminAccess ? undefined : userId,
        dto.name,
        dto.description,
        dto.riskLevel,
        userId,
        userIp,
        dto.status,
        dto.isPrimary,
      ),
    );

    // Fetch updated portfolio to return
    const result: PortfolioWithRequestStatus = await this.queryBus.execute(
      new GetPortfolioByIdQuery(id, hasAdminAccess ? undefined : userId),
    );

    return this.mapToPortfolioResponse(result);
  }

  @ApiOperation({
    summary: 'Delete portfolio',
    description: 'Soft delete a portfolio',
  })
  @ApiParam({
    name: 'id',
    example: 'PTF-00000001',
    description: 'The portfolio ID',
  })
  @ApiNoContentResponse({
    description: 'Portfolio deleted successfully',
  })
  @ApiNotFoundResponse({
    description: 'Portfolio not found',
  })
  @ApiForbiddenResponse({
    description: 'Access denied to portfolio',
  })
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async deletePortfolio(
    @Param('id') id: string,
    @Request() req: any,
  ): Promise<void> {
    const userId = req.user.id;

    await this.commandBus.execute(new DeletePortfolioCommand(id, userId));
  }

  private hasPermission(req: any, permissionCode: string): boolean {
    return (
      req.user.permissions?.some(
        (p: { code: string }) => p.code === permissionCode || p.code === '*:*',
      ) ?? false
    );
  }

  private mapToPortfolioResponse(
    item: PortfolioWithRequestStatus,
  ): PortfolioResponseDto {
    const portfolio = item.portfolio;
    return {
      id: portfolio.id,
      name: portfolio.name,
      description: portfolio.description,
      riskLevel: portfolio.riskLevel,
      companyId: portfolio.companyId,
      userName: item.userName,
      userId: portfolio.userId ?? undefined,
      status: portfolio.status,
      isPrimary: portfolio.isPrimary,
      details: portfolio.details?.map(TemplateDetailResponseDto.fromResult),
      createdAt: portfolio.createdAt,
      updatedAt: portfolio.updatedAt,
    };
  }
}
