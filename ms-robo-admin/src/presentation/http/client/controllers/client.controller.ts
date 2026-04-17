import {
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Query,
  Request,
  UseGuards,
} from '@nestjs/common';
import { QueryBus } from '@nestjs/cqrs';
import {
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';

import { GetMyAccountsQuery } from '@core/application/client/queries/get-my-accounts/get-my-accounts.query';
import { GetClientsQuery } from '@core/application/client/queries/get-clients/get-clients.query';
import { GetClientByIdQuery } from '@core/application/client/queries/get-client-by-id/get-client-by-id.query';
import type { GetMyAccountsResult } from '@core/application/client/queries/get-my-accounts/get-my-accounts.result';
import type { ClientEntity } from '@persistence/entities';
import type { PaginatedResult } from '@shared/types/pagination.type';
import { Permissions } from '@shared/constants/permissions';
import { PermissionGuard } from '@presentation/http/shared/guards/permission.guard';
import { RequirePermission } from '@presentation/http/shared/decorators/require-permission.decorator';
import {
  ClientAccountsResponseDto,
  ClientResponseDto,
  PaginatedClientResponseDto,
  QueryClientsDto,
} from '../dto';

@ApiTags('Clients')
@ApiBearerAuth()
@ApiUnauthorizedResponse({
  description: 'Unauthorized - Invalid or missing token',
})
@Controller({
  path: 'clients',
  version: '1',
})
export class ClientController {
  constructor(private readonly queryBus: QueryBus) {}

  @ApiOperation({
    summary: 'List clients (paginated)',
    description:
      'Retrieve a paginated list of clients with optional search and status filters',
  })
  @ApiOkResponse({
    type: PaginatedClientResponseDto,
    description: 'Paginated list of clients',
  })
  @ApiForbiddenResponse({ description: 'Insufficient permissions' })
  @Get()
  @HttpCode(HttpStatus.OK)
  @UseGuards(PermissionGuard)
  @RequirePermission(Permissions.CLIENTS_READ)
  async getClients(
    @Query() query: QueryClientsDto,
  ): Promise<PaginatedClientResponseDto> {
    const result: PaginatedResult<ClientEntity> = await this.queryBus.execute(
      new GetClientsQuery(
        { search: query.search, status: query.status },
        {
          page: query.page,
          limit: query.limit,
          sortBy: query.sortBy,
          sortOrder: query.sortOrder,
        },
      ),
    );

    return PaginatedClientResponseDto.fromResult(result);
  }

  @ApiOperation({
    summary: 'Get my accounts with portfolios',
    description:
      'Retrieve all accounts belonging to the authenticated client with their associated portfolios',
  })
  @ApiOkResponse({
    type: ClientAccountsResponseDto,
    description: 'List of accounts with portfolio information',
  })
  @Get('me/accounts')
  @HttpCode(HttpStatus.OK)
  async getMyAccounts(@Request() req: any): Promise<ClientAccountsResponseDto> {
    const userId = req.user.id;

    const result: GetMyAccountsResult = await this.queryBus.execute(
      new GetMyAccountsQuery(userId),
    );

    return { data: result };
  }

  @ApiOperation({
    summary: 'Get client by ID',
    description: 'Retrieve a single client by their ID',
  })
  @ApiOkResponse({
    type: ClientResponseDto,
    description: 'Client details',
  })
  @ApiNotFoundResponse({ description: 'Client not found' })
  @ApiForbiddenResponse({ description: 'Insufficient permissions' })
  @Get(':id')
  @HttpCode(HttpStatus.OK)
  @UseGuards(PermissionGuard)
  @RequirePermission(Permissions.CLIENTS_READ)
  async getClientById(@Param('id') id: string): Promise<ClientResponseDto> {
    const client: ClientEntity = await this.queryBus.execute(
      new GetClientByIdQuery(id),
    );

    return ClientResponseDto.fromEntity(client);
  }
}
