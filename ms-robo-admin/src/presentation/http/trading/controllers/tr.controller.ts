import {
  Controller,
  Get,
  Post,
  Body,
  Request,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import {
  ApiTags,
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
} from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { RolesGuard } from '@presentation/http/shared/guards/roles.guard';
import { Roles } from '@presentation/http/shared/decorators/roles.decorator';
import { RoleEnum } from '@core/domain/identity/entities/role.enum';
import { GetTrAccountsQuery } from '@core/application/trading/queries/get-tr-accounts/get-tr-accounts.query';
import { GetTrCodesQuery } from '@core/application/trading/queries/get-tr-codes/get-tr-codes.query';
import { CreateTrPortfolioRequestCommand } from '@core/application/trading/commands/create-tr-portfolio-request/create-tr-portfolio-request.command';
import { CreateTrPortfolioRequestDto } from '../dto/create-tr-portfolio-request.dto';

@ApiTags('Trading Representative')
@ApiBearerAuth()
@UseGuards(AuthGuard('jwt'), RolesGuard)
@Roles(RoleEnum.TradingRepresentative)
@Controller({
  path: 'tr',
  version: '1',
})
export class TrController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
  ) {}

  @Get('accounts')
  @ApiOperation({
    summary: 'List TR managed accounts',
    description:
      'Returns all accounts accessible by the authenticated TR user via TR codes',
  })
  @ApiResponse({
    status: 200,
    description: 'List of managed accounts',
  })
  async getTrAccounts(@Request() req) {
    const accounts = await this.queryBus.execute(
      new GetTrAccountsQuery(req.user.id),
    );

    return {
      data: accounts.map((account) => ({
        id: account.id,
        name: account.name,
        shortName: account.shortName,
        accountGroupId: account.accountGroupId,
        status: account.status,
        openDate: account.openDate,
      })),
    };
  }

  @Get('codes')
  @ApiOperation({
    summary: 'List TR codes',
    description:
      'Returns all TR codes for the authenticated TR user with account counts',
  })
  @ApiResponse({
    status: 200,
    description: 'List of TR codes with account counts',
  })
  async getTrCodes(@Request() req) {
    const codes = await this.queryBus.execute(new GetTrCodesQuery(req.user.id));

    return { data: codes };
  }

  @Post('portfolio-requests')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Create portfolio change request',
    description:
      'TR creates a portfolio change request for a managed account. Starts in PENDING_USER_CONFIRMATION status.',
  })
  @ApiResponse({
    status: 201,
    description: 'Portfolio request created',
  })
  async createPortfolioRequest(
    @Request() req,
    @Body() dto: CreateTrPortfolioRequestDto,
  ) {
    const result = await this.commandBus.execute(
      new CreateTrPortfolioRequestCommand(
        req.user.id,
        dto.accountId,
        dto.suggestedPortfolioId,
        dto.reason,
        req.user.username ?? req.user.id,
        req.ip,
      ),
    );

    return {
      id: result.request.id,
      accountId: result.request.accountId,
      requestType: result.request.requestType,
      status: result.request.status,
      requestDate: result.request.requestDate,
      details: result.request.details,
    };
  }
}
