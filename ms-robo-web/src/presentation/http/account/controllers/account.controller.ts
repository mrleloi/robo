import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Request,
} from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import {
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { UpdateAccountCommand } from '@core/application/account/commands/update-account/update-account.command';
import { UpdateAccountDto, AccountResponseDto } from '../dto';
import type { AccountEntity } from '@persistence/entities';

@ApiTags('Accounts')
@ApiBearerAuth()
@ApiUnauthorizedResponse({
  description: 'Unauthorized - Invalid or missing token',
})
@Controller({
  path: 'accounts',
  version: '1',
})
export class AccountController {
  constructor(private readonly commandBus: CommandBus) {}

  @ApiOperation({
    summary: 'Update account',
    description: 'Update account name for the authenticated user',
  })
  @ApiParam({
    name: 'id',
    example: 'ACC-00000001',
    description: 'The account ID',
  })
  @ApiOkResponse({
    type: AccountResponseDto,
    description: 'Updated account details',
  })
  @ApiNotFoundResponse({
    description: 'Account not found',
  })
  @ApiForbiddenResponse({
    description: 'Access denied to account',
  })
  @Patch(':id')
  @HttpCode(HttpStatus.OK)
  async updateAccount(
    @Param('id') id: string,
    @Body() dto: UpdateAccountDto,
    @Request() req: any,
  ): Promise<AccountResponseDto> {
    const userId = req.user.id;
    const userIp = req.ip;

    const result: AccountEntity = await this.commandBus.execute(
      new UpdateAccountCommand(id, userId, dto.name, userId, userIp, {
        bankAccountNumber: dto.bankAccountNumber,
        bankName: dto.bankName,
        bankCode: dto.bankCode,
        beneficiaryName: dto.beneficiaryName,
      }),
    );

    return AccountResponseDto.fromEntity(result);
  }
}
