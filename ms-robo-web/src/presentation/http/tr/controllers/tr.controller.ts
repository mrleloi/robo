import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Request,
  ForbiddenException,
} from '@nestjs/common';
import {
  ApiTags,
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
} from '@nestjs/swagger';
import { CommandBus } from '@nestjs/cqrs';
import { RoleEnum } from '@core/domain/identity/entities/role.enum';
import { TrAccessService } from '@core/application/shared/services';
import { TrAccountsResponseDto } from '../dto/tr-accounts-response.dto';
import {
  CreateRiskProfileRequestDto,
  CreateRiskProfileRequestResponseDto,
} from '../dto/create-risk-profile-request.dto';
import {
  CreateStrategyChangeRequestDto,
  CreateStrategyChangeRequestResponseDto,
} from '../dto/create-strategy-change-request.dto';
import { CreateTrRiskProfileRequestCommand } from '@core/application/tr/commands/create-tr-risk-profile-request/create-tr-risk-profile-request.command';
import { CreateTrStrategyChangeRequestCommand } from '@core/application/tr/commands/create-tr-strategy-change-request/create-tr-strategy-change-request.command';

@ApiTags('TR')
@ApiBearerAuth()
@Controller({
  path: 'tr',
  version: '1',
})
export class TrController {
  constructor(
    private readonly trAccessService: TrAccessService,
    private readonly commandBus: CommandBus,
  ) {}

  @Get('accounts')
  @ApiOperation({ summary: 'Get accounts managed by the logged-in TR' })
  @ApiResponse({
    status: 200,
    description: 'List of accounts managed by TR',
    type: TrAccountsResponseDto,
  })
  async getAccounts(@Request() req): Promise<TrAccountsResponseDto> {
    const userId = req.user.id;
    const role = req.user.role;

    if (role !== RoleEnum.TradingRepresentative) {
      throw new ForbiddenException(
        'Only trading representatives can access this endpoint',
      );
    }

    const accounts = await this.trAccessService.getManagedAccounts(userId);

    return {
      data: accounts.map((acc) => ({
        id: acc.id,
        name: acc.name,
        userId: acc.userId,
        clientName: acc.clientName ?? acc.name ?? '',
        username: acc.username,
        status: acc.status,
      })),
    };
  }

  @Post('risk-profile-requests')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Create risk profile request for a client',
    description:
      'TR fills questionnaire on behalf of a client. Creates a portfolio request pending client confirmation.',
  })
  @ApiResponse({
    status: 201,
    description: 'Risk profile request created',
    type: CreateRiskProfileRequestResponseDto,
  })
  async createRiskProfileRequest(
    @Body() dto: CreateRiskProfileRequestDto,
    @Request() req,
  ): Promise<CreateRiskProfileRequestResponseDto> {
    const role = req.user.role;

    if (role !== RoleEnum.TradingRepresentative) {
      throw new ForbiddenException(
        'Only trading representatives can access this endpoint',
      );
    }

    const result = await this.commandBus.execute(
      new CreateTrRiskProfileRequestCommand(
        req.user.id,
        dto.targetUserId,
        dto.answers,
        req.user.username ?? req.user.id,
        req.ip,
      ),
    );

    return {
      requestId: result.requestId,
      submissionId: result.submissionId,
      targetUserId: result.targetUserId,
      suggestedRiskLevel: result.suggestedRiskLevel,
      riskProfileType: result.riskProfileType,
      status: result.status,
    };
  }

  @Post('strategy-change-requests')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Create strategy change request for a client',
    description:
      'TR requests a strategy change for a client portfolio. Creates a request pending client confirmation.',
  })
  @ApiResponse({
    status: 201,
    description: 'Strategy change request created',
    type: CreateStrategyChangeRequestResponseDto,
  })
  async createStrategyChangeRequest(
    @Body() dto: CreateStrategyChangeRequestDto,
    @Request() req,
  ): Promise<CreateStrategyChangeRequestResponseDto> {
    const role = req.user.role;

    if (role !== RoleEnum.TradingRepresentative) {
      throw new ForbiddenException(
        'Only trading representatives can access this endpoint',
      );
    }

    const result = await this.commandBus.execute(
      new CreateTrStrategyChangeRequestCommand(
        req.user.id,
        dto.targetUserId,
        dto.currentPortfolioId,
        dto.newRiskLevel,
        req.user.username ?? req.user.id,
        req.ip,
      ),
    );

    return {
      requestId: result.requestId,
      targetUserId: result.targetUserId,
      currentRiskLevel: result.currentRiskLevel,
      suggestedRiskLevel: result.suggestedRiskLevel,
      status: result.status,
    };
  }
}
