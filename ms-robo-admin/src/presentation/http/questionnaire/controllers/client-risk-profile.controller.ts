import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Query,
  Request,
  UseGuards,
} from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import {
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { PermissionGuard } from '@presentation/http/shared/guards/permission.guard';
import { RequirePermission } from '@presentation/http/shared/decorators/require-permission.decorator';

// Commands
import { UpdateClientRiskProfileCommand } from '@core/application/questionnaire/commands/update-client-risk-profile/update-client-risk-profile.command';

// Queries
import { GetClientRiskProfileQuery } from '@core/application/questionnaire/queries/get-client-risk-profile/get-client-risk-profile.query';
import { GetClientAccountsQuery } from '@core/application/questionnaire/queries/get-client-accounts/get-client-accounts.query';
import type { GetClientAccountsResult } from '@core/application/questionnaire/queries/get-client-accounts/get-client-accounts.result';

// DTOs
import { UpdateClientRiskProfileDto } from '../dto/update-client-risk-profile.dto';
import {
  ClientRiskProfileResponseDto,
  UpdateClientRiskProfileResponseDto,
} from '../dto/client-risk-profile-response.dto';
import { ClientAccountsResponseDto } from '../dto/client-accounts-response.dto';

// Result types
import type { ClientRiskProfileResult } from '@core/application/questionnaire/queries/get-client-risk-profile/get-client-risk-profile.result';
import type { UpdateClientRiskProfileResult } from '@core/application/questionnaire/commands/update-client-risk-profile/update-client-risk-profile.result';

@ApiTags('Client Risk Profile')
@ApiBearerAuth()
@ApiUnauthorizedResponse({
  description: 'Unauthorized - Invalid or missing token',
})
@ApiForbiddenResponse({
  description: 'Forbidden - Admin access required',
})
@UseGuards(PermissionGuard)
@Controller({
  version: '1',
})
export class ClientRiskProfileController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
  ) {}

  @ApiOperation({
    summary: 'Get all accounts for a client with portfolio info',
    description:
      'Returns all accounts linked to a client with their current portfolio, risk profile summary, and pending request status',
  })
  @ApiParam({
    name: 'clientId',
    example: 'USR-00000001',
    description: 'The client/user ID',
  })
  @ApiOkResponse({
    type: () => ClientAccountsResponseDto,
    description: 'List of client accounts with portfolio info',
  })
  @RequirePermission({ code: 'questionnaires:read', scope: 'branch' })
  @Get('clients/:clientId/accounts')
  @HttpCode(HttpStatus.OK)
  async getClientAccounts(
    @Param('clientId') clientId: string,
  ): Promise<ClientAccountsResponseDto> {
    const result: GetClientAccountsResult = await this.queryBus.execute(
      new GetClientAccountsQuery(clientId),
    );

    return ClientAccountsResponseDto.fromResult(result);
  }

  @ApiOperation({
    summary: "Get client's current risk profile",
    description:
      'Retrieve the latest risk profile submission for a client, including score, answers, and linked portfolio info',
  })
  @ApiParam({
    name: 'clientId',
    example: 'USR-00000001',
    description: 'The client/user ID',
  })
  @ApiQuery({
    name: 'accountId',
    required: false,
    example: 'ACC-00000001',
    description: 'Optional account ID to filter the risk profile by',
  })
  @ApiOkResponse({
    type: () => ClientRiskProfileResponseDto,
    description: "Client's current risk profile",
  })
  @ApiNotFoundResponse({
    description: 'No risk profile submission found for this client',
  })
  @RequirePermission({ code: 'questionnaires:read', scope: 'branch' })
  @Get('clients/:clientId/risk-profile')
  @HttpCode(HttpStatus.OK)
  async getClientRiskProfile(
    @Param('clientId') clientId: string,
    @Query('accountId') accountId?: string,
  ): Promise<ClientRiskProfileResponseDto> {
    const result: ClientRiskProfileResult = await this.queryBus.execute(
      new GetClientRiskProfileQuery(clientId, accountId),
    );

    return ClientRiskProfileResponseDto.fromResult(result);
  }

  @ApiOperation({
    summary: "Override client's risk profile",
    description:
      "Admin override of a client's risk profile. Updates the submission as overridden and adjusts the linked portfolio's risk level.",
  })
  @ApiParam({
    name: 'clientId',
    example: 'USR-00000001',
    description: 'The client/user ID',
  })
  @ApiOkResponse({
    type: () => UpdateClientRiskProfileResponseDto,
    description: 'Risk profile successfully overridden',
  })
  @ApiNotFoundResponse({
    description: 'No risk profile submission found for this client',
  })
  @RequirePermission('questionnaires:manage')
  @Patch('clients/:clientId/risk-profile')
  @HttpCode(HttpStatus.OK)
  async updateClientRiskProfile(
    @Param('clientId') clientId: string,
    @Body() dto: UpdateClientRiskProfileDto,
    @Request() req,
  ): Promise<UpdateClientRiskProfileResponseDto> {
    const result: UpdateClientRiskProfileResult = await this.commandBus.execute(
      new UpdateClientRiskProfileCommand(
        clientId,
        dto.newRiskProfileType,
        dto.reason,
        req.user.id,
      ),
    );

    return {
      submissionId: result.submissionId,
      userId: result.userId,
      riskProfileType: result.riskProfileType,
      riskLevel: result.riskLevel,
      isOverridden: result.isOverridden,
      portfolioId: result.portfolioId,
    };
  }
}
