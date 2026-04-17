import {
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Query,
  Request,
} from '@nestjs/common';
import { QueryBus } from '@nestjs/cqrs';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';

import { GetMyAccountsQuery } from '@core/application/client/queries/get-my-accounts/get-my-accounts.query';
import type { GetMyAccountsResult } from '@core/application/client/queries/get-my-accounts/get-my-accounts.result';
import { TrAccessService } from '@core/application/shared/services';
import { ClientAccountsResponseDto } from '../dto';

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
  constructor(
    private readonly queryBus: QueryBus,
    private readonly trAccessService: TrAccessService,
  ) {}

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
  async getMyAccounts(
    @Query('userId') queryUserId: string,
    @Request() req: any,
  ): Promise<ClientAccountsResponseDto> {
    const userId = await this.trAccessService.resolveUserId(req, queryUserId);

    const result: GetMyAccountsResult = await this.queryBus.execute(
      new GetMyAccountsQuery(userId),
    );

    return { data: result };
  }
}
