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
} from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { TrAccessService } from '@core/application/shared/services/tr-access.service';
import {
  ApiBearerAuth,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
  ApiForbiddenResponse,
} from '@nestjs/swagger';

// Queries
import { GetMyPortfoliosQuery } from '@core/application/portfolio/queries/get-my-portfolios/get-my-portfolios.query';
import { GetPortfolioByIdQuery } from '@core/application/portfolio/queries/get-portfolio-by-id/get-portfolio-by-id.query';

// Commands
import { UpdatePortfolioCommand } from '@core/application/portfolio/commands/update-portfolio/update-portfolio.command';
import { DeletePortfolioCommand } from '@core/application/portfolio/commands/delete-portfolio/delete-portfolio.command';
import { UpdatePortfolioStrategyCommand } from '@core/application/portfolio/commands/update-portfolio-strategy/update-portfolio-strategy.command';

// Ports
import {
  PaginatedPortfolioResult,
  PortfolioWithRequestStatus,
} from '@core/application/portfolio-request/ports';

// DTOs
import {
  QueryMyPortfoliosDto,
  UpdatePortfolioDto,
  UpdatePortfolioStrategyDto,
  PortfolioResponseDto,
  PaginatedPortfolioResponseDto,
} from '../dto';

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
    private readonly trAccessService: TrAccessService,
  ) {}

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
    const userId = await this.trAccessService.resolveUserId(req, query.userId);

    const result: PaginatedPortfolioResult = await this.queryBus.execute(
      new GetMyPortfoliosQuery(
        userId,
        query.page,
        query.limit,
        query.sortBy,
        query.sortOrder,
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
    summary: 'Update portfolio strategy',
    description:
      'Change the portfolio strategy risk level. Updates the existing portfolio in-place.',
  })
  @ApiOkResponse({ description: 'Portfolio updated with new strategy' })
  @Patch('my-strategy')
  @HttpCode(HttpStatus.OK)
  async updateMyStrategy(
    @Body() dto: UpdatePortfolioStrategyDto,
    @Request() req: any,
  ): Promise<PortfolioResponseDto> {
    const userId = req.user.id;
    const result = await this.commandBus.execute(
      new UpdatePortfolioStrategyCommand(userId, dto.riskLevel),
    );
    const portfolioResult: PortfolioWithRequestStatus =
      await this.queryBus.execute(
        new GetPortfolioByIdQuery(result.portfolio.id, userId),
      );
    return this.mapToPortfolioResponse(portfolioResult);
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
    @Query('userId') queryUserId?: string,
    @Request() req?: any,
  ): Promise<PortfolioResponseDto> {
    const userId = await this.trAccessService.resolveUserId(req, queryUserId);

    const result: PortfolioWithRequestStatus = await this.queryBus.execute(
      new GetPortfolioByIdQuery(id, userId),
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

    await this.commandBus.execute(
      new UpdatePortfolioCommand(
        id,
        userId,
        dto.name,
        dto.description,
        dto.riskLevel,
        userId,
        userIp,
      ),
    );

    // Fetch updated portfolio to return
    const result: PortfolioWithRequestStatus = await this.queryBus.execute(
      new GetPortfolioByIdQuery(id, userId),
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

  private mapToPortfolioResponse(
    item: PortfolioWithRequestStatus,
  ): PortfolioResponseDto {
    return {
      id: item.portfolio.id,
      name: item.portfolio.name,
      description: item.portfolio.description,
      riskLevel: item.portfolio.riskLevel,
      userId: item.portfolio.userId,
      status: item.portfolio.status,
      isPrimary: item.portfolio.isPrimary,
      requestId: item.requestId,
      requestStatus: item.requestStatus,
      submission: item.submission
        ? {
            id: item.submission.id,
            questionGoal: item.submission.questionGoal,
            answerDate: item.submission.answerDate,
            answers: item.submission.answers?.map((a) => ({
              questionId: a.questionId,
              questionName: a.questionName,
              questionDetail: a.questionDetail,
              answer: a.answer,
            })),
          }
        : undefined,
      details: item.details?.map((d) => ({
        id: d.id,
        lineId: d.lineId,
        name: d.name,
        instrumentId: d.instrumentId,
        instrumentName: d.instrumentName,
        assetClass: d.assetClass,
        market: d.market,
        weightage: d.weightage ? Number(d.weightage) : null,
      })),
      createdAt: item.portfolio.createdAt,
      updatedAt: item.portfolio.updatedAt,
    };
  }
}
