import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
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
import { CreateAccountGroupCommand } from '@core/application/account/commands/create-account-group/create-account-group.command';
import { UpdateAccountGroupCommand } from '@core/application/account/commands/update-account-group/update-account-group.command';
import { DeleteAccountGroupCommand } from '@core/application/account/commands/delete-account-group/delete-account-group.command';
import { GetAccountGroupQuery } from '@core/application/account/queries/get-account-group/get-account-group.query';
import { GetAccountGroupsQuery } from '@core/application/account/queries/get-account-groups/get-account-groups.query';
import {
  CreateAccountGroupDto,
  UpdateAccountGroupDto,
  QueryAccountGroupsDto,
  AccountGroupResponseDto,
} from '../dto';
import type { AccountGroupEntity } from '@persistence/entities';
import { Permissions } from '@shared/constants/permissions';

@ApiTags('Account Groups')
@ApiBearerAuth()
@ApiUnauthorizedResponse({
  description: 'Unauthorized - Invalid or missing token',
})
@ApiForbiddenResponse({ description: 'Forbidden - Insufficient permissions' })
@UseGuards(PermissionGuard)
@Controller({
  path: 'account-groups',
  version: '1',
})
export class AccountGroupController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
  ) {}

  @ApiOperation({
    summary: 'Create a new account group',
    description: 'Create a new account group with auto-generated ID',
  })
  @ApiCreatedResponse({
    type: AccountGroupResponseDto,
    description: 'The created account group',
  })
  @RequirePermission(Permissions.ACCOUNT_GROUPS_MANAGE)
  @Post()
  @HttpCode(HttpStatus.CREATED)
  async createAccountGroup(
    @Body() dto: CreateAccountGroupDto,
  ): Promise<AccountGroupResponseDto> {
    const accountGroup: AccountGroupEntity = await this.commandBus.execute(
      new CreateAccountGroupCommand(dto.name, dto.category, dto.tradeSource),
    );

    return AccountGroupResponseDto.fromEntity(accountGroup);
  }

  @ApiOperation({
    summary: 'Get all account groups',
    description:
      'List all account groups with pagination, filtering, and sorting',
  })
  @ApiOkResponse({
    type: [AccountGroupResponseDto],
    description: 'List of account groups',
  })
  @RequirePermission(Permissions.ACCOUNT_GROUPS_READ)
  @Get()
  async getAccountGroups(
    @Query() query: QueryAccountGroupsDto,
  ): Promise<AccountGroupResponseDto[]> {
    const accountGroups: AccountGroupEntity[] = await this.queryBus.execute(
      new GetAccountGroupsQuery(
        { page: query.page ?? 1, limit: query.limit ?? 10 },
        query.category || query.tradeSource
          ? { category: query.category, tradeSource: query.tradeSource }
          : null,
        query.orderBy
          ? [{ orderBy: query.orderBy, order: query.order ?? 'DESC' }]
          : null,
      ),
    );

    return accountGroups.map(AccountGroupResponseDto.fromEntity);
  }

  @ApiOperation({
    summary: 'Get account group by ID',
    description: 'Retrieve a single account group by its ID',
  })
  @ApiOkResponse({
    type: AccountGroupResponseDto,
    description: 'The account group',
  })
  @ApiNotFoundResponse({
    description: 'Account group not found',
  })
  @RequirePermission(Permissions.ACCOUNT_GROUPS_READ)
  @Get(':id')
  async getAccountGroup(
    @Param('id') id: string,
  ): Promise<AccountGroupResponseDto | null> {
    const accountGroup: AccountGroupEntity | null = await this.queryBus.execute(
      new GetAccountGroupQuery(id),
    );

    return accountGroup
      ? AccountGroupResponseDto.fromEntity(accountGroup)
      : null;
  }

  @ApiOperation({
    summary: 'Update an account group',
    description: 'Update an existing account group by ID',
  })
  @ApiOkResponse({
    type: AccountGroupResponseDto,
    description: 'The updated account group',
  })
  @ApiNotFoundResponse({
    description: 'Account group not found',
  })
  @RequirePermission(Permissions.ACCOUNT_GROUPS_MANAGE)
  @Patch(':id')
  async updateAccountGroup(
    @Param('id') id: string,
    @Body() dto: UpdateAccountGroupDto,
  ): Promise<AccountGroupResponseDto> {
    const accountGroup: AccountGroupEntity = await this.commandBus.execute(
      new UpdateAccountGroupCommand(
        id,
        dto.name,
        dto.category,
        dto.tradeSource,
      ),
    );

    return AccountGroupResponseDto.fromEntity(accountGroup);
  }

  @ApiOperation({
    summary: 'Delete an account group',
    description: 'Soft delete an account group by ID',
  })
  @ApiNoContentResponse({
    description: 'Account group deleted successfully',
  })
  @ApiNotFoundResponse({
    description: 'Account group not found',
  })
  @RequirePermission(Permissions.ACCOUNT_GROUPS_MANAGE)
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async deleteAccountGroup(@Param('id') id: string): Promise<void> {
    await this.commandBus.execute(new DeleteAccountGroupCommand(id));
  }
}
