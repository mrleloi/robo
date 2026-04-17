import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  NotFoundException,
  Param,
  Patch,
  Post,
  Query,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { DeepPartial, Repository } from 'typeorm';
import {
  ApiBearerAuth,
  ApiConsumes,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiProduces,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import type { Response } from 'express';
import { parseUploadedFile } from '@shared/utils';
import { PermissionGuard } from '@presentation/http/shared/guards/permission.guard';
import { RequirePermission } from '@presentation/http/shared/decorators/require-permission.decorator';
import { RolesGuard } from '@presentation/http/shared/guards/roles.guard';
import { Roles } from '@presentation/http/shared/decorators/roles.decorator';
import { RoleEnum } from '@core/domain/identity/entities/role.enum';
import {
  TrCodeEntity,
  TrCodeAccountEntity,
  TrCodeClientEntity,
  ClientEntity,
  ClientAccountEntity,
  EntityStatus,
} from '@persistence/entities';
import { ID_GENERATOR } from '@shared/constants/injection-tokens';
import type { IdGeneratorPort } from '@core/application/shared/ports/id-generator.port';

// Commands
import { CreateUserCommand } from '@core/application/identity/commands/create-user/create-user.command';
import { UpdateUserCommand } from '@core/application/identity/commands/update-user/update-user.command';
import { DeleteUserCommand } from '@core/application/identity/commands/delete-user/delete-user.command';
import { BulkImportUsersCommand } from '@core/application/identity/commands/bulk-import-users/bulk-import-users.command';

// Queries
import { GetUserQuery } from '@core/application/identity/queries/get-user/get-user.query';
import { GetUsersQuery } from '@core/application/identity/queries/get-users/get-users.query';
import { ExportUsersQuery } from '@core/application/identity/queries/export-users/export-users.query';
import { GetManagedClientsQuery } from '@core/application/identity/queries/get-managed-clients/get-managed-clients.query';

// DTOs
import {
  CreateUserDto,
  UpdateUserDto,
  QueryUsersDto,
  UserResponseDto,
  BulkImportUsersDto,
  BulkImportUsersResultDto,
} from '../dto';

// Result types
import type { CreateUserResult } from '@core/application/identity/commands/create-user/create-user.result';
import type { UpdateUserResult } from '@core/application/identity/commands/update-user/update-user.result';
import type { GetUserResult } from '@core/application/identity/queries/get-user/get-user.result';
import type { GetUsersResult } from '@core/application/identity/queries/get-users/get-users.result';
import type { ExportUsersResult } from '@core/application/identity/queries/export-users/export-users.result';
import type { BulkImportUsersResult } from '@core/application/identity/commands/bulk-import-users/bulk-import-users.result';
import type { ManagedClientResult } from '@core/application/identity/queries/get-managed-clients/get-managed-clients.result';

@ApiTags('Users')
@ApiBearerAuth()
@ApiUnauthorizedResponse({
  description: 'Unauthorized - Invalid or missing token',
})
@ApiForbiddenResponse({
  description: 'Forbidden - Insufficient permissions',
})
@UseGuards(PermissionGuard)
@RequirePermission('users:manage')
@Controller({
  path: 'users',
  version: '1',
})
export class UsersController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
    @InjectRepository(TrCodeEntity)
    private readonly trCodeRepo: Repository<TrCodeEntity>,
    @InjectRepository(TrCodeAccountEntity)
    private readonly trCodeAccountRepo: Repository<TrCodeAccountEntity>,
    @InjectRepository(TrCodeClientEntity)
    private readonly trCodeClientRepo: Repository<TrCodeClientEntity>,
    @InjectRepository(ClientEntity)
    private readonly clientRepo: Repository<ClientEntity>,
    @InjectRepository(ClientAccountEntity)
    private readonly clientAccountRepo: Repository<ClientAccountEntity>,
    @Inject(ID_GENERATOR)
    private readonly idGenerator: IdGeneratorPort,
  ) {}

  @ApiOperation({
    summary: 'Create a new user',
    description:
      'Create a new user with basic information. ' +
      'Restricted to SystemAdministrator role.',
  })
  @ApiCreatedResponse({
    type: () => UserResponseDto,
    description: 'The created user',
  })
  @UseGuards(RolesGuard)
  @Roles(RoleEnum.SystemAdministrator)
  @Post()
  @HttpCode(HttpStatus.CREATED)
  async create(@Body() dto: CreateUserDto): Promise<UserResponseDto> {
    const result: CreateUserResult = await this.commandBus.execute(
      new CreateUserCommand(
        dto.username,
        dto.password,
        dto.roleId,
        dto.firstName,
        dto.lastName,
        dto.companyId,
        dto.contactId,
      ),
    );

    return UserResponseDto.fromUser(result.user);
  }

  @ApiOperation({
    summary: 'Get all users with pagination (CQRS)',
    description:
      'Retrieve users with pagination, filtering, and sorting. ' +
      'Includes related Agent/Client/Account information.',
  })
  @ApiOkResponse({
    type: [UserResponseDto],
    description: 'List of users with relations',
  })
  @Get()
  @HttpCode(HttpStatus.OK)
  async findAll(@Query() query: QueryUsersDto): Promise<UserResponseDto[]> {
    const results: GetUsersResult = await this.queryBus.execute(
      new GetUsersQuery(
        {
          page: query.page ?? 1,
          limit: query.limit ?? 10,
        },
        query.role ? { role: query.role } : null,
        query.orderBy
          ? [
              {
                orderBy: query.orderBy,
                order: query.order ?? 'DESC',
              },
            ]
          : null,
      ),
    );

    return results.map((r) => UserResponseDto.fromUserWithRelations(r));
  }

  @ApiOperation({
    summary: 'Export users',
    description:
      'Export users to CSV or JSON format. ' +
      'Restricted to SystemAdministrator role.',
  })
  @ApiProduces('text/csv', 'application/json')
  @ApiOkResponse({
    description: 'Users exported successfully',
  })
  @UseGuards(RolesGuard)
  @Roles(RoleEnum.SystemAdministrator)
  @Get('export')
  async exportUsers(
    @Query() filterQuery: QueryUsersDto,
    @Res() res: Response,
  ): Promise<void> {
    const format = filterQuery.format ?? 'csv';
    const result: ExportUsersResult = await this.queryBus.execute(
      new ExportUsersQuery(format, {
        role: filterQuery.role,
      }),
    );

    res.setHeader('Content-Type', result.contentType);
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${result.filename}"`,
    );
    res.send(result.data);
  }

  @ApiOperation({
    summary: 'Bulk import users',
    description:
      'Import multiple users from a CSV or JSON file. ' +
      'Restricted to SystemAdministrator role.',
  })
  @ApiConsumes('multipart/form-data')
  @ApiOkResponse({
    type: BulkImportUsersResultDto,
    description: 'Import result with success and error counts',
  })
  @UseGuards(RolesGuard)
  @Roles(RoleEnum.SystemAdministrator)
  @UseInterceptors(FileInterceptor('file'))
  @Post('import')
  async bulkImport(
    @UploadedFile() file: Express.Multer.File,
    @Body() dto: BulkImportUsersDto,
  ): Promise<BulkImportUsersResultDto> {
    const users = this.parseFile(file);

    const result: BulkImportUsersResult = await this.commandBus.execute(
      new BulkImportUsersCommand(users, dto.mode ?? 'create'),
    );

    return {
      total: result.total,
      created: result.created,
      updated: result.updated,
      failed: result.failed,
      errors: result.errors,
    };
  }

  @ApiOperation({
    summary: 'Get managed clients for a TR user',
    description:
      'Retrieve clients managed by a Trading Representative user. ' +
      'Traverses Agent → TR Codes → Accounts → Client Accounts → Clients.',
  })
  @ApiOkResponse({
    description: 'List of managed clients',
  })
  @Get(':id/managed-clients')
  @HttpCode(HttpStatus.OK)
  async getManagedClients(
    @Param('id') id: string,
  ): Promise<ManagedClientResult[]> {
    return this.queryBus.execute(new GetManagedClientsQuery(id));
  }

  @ApiOperation({
    summary: 'Get assignable clients for a TR user',
    description:
      'Retrieve clients that can be assigned to a Trading Representative. ' +
      'Returns clients whose accounts are not yet linked to this TR.',
  })
  @ApiOkResponse({
    description: 'List of assignable clients with their accounts',
  })
  @Get(':id/assignable-clients')
  @HttpCode(HttpStatus.OK)
  async getAssignableClients(
    @Param('id') id: string,
    @Query('search') search?: string,
  ): Promise<any[]> {
    // Get user IDs already managed by ANY TR (via TrCodeClient -> Client -> User)
    const managedRows = await this.trCodeClientRepo
      .createQueryBuilder('tcc')
      .innerJoin('tcc.trCode', 'tc')
      .innerJoin('clients', 'c', 'c.id = tcc.client_id')
      .select('DISTINCT c.user_id', 'userId')
      .where('tc.status = :status', { status: EntityStatus.ACTIVE })
      .getRawMany();

    const managedUserIds = managedRows
      .map((r: any) => r.userId)
      .filter(Boolean);

    // Find client-type users NOT managed by any TR, filtered by username
    const qb = this.clientRepo.manager
      .createQueryBuilder()
      .select([
        'u.id AS "userId"',
        'u.username AS "username"',
        'u."firstName" AS "firstName"',
        'u."lastName" AS "lastName"',
      ])
      .from('users', 'u')
      .innerJoin('roles', 'r', 'r.id = u.role_id')
      .where('r.user_type = :userType', { userType: 'client' })
      .andWhere('u."deletedAt" IS NULL');

    if (managedUserIds.length > 0) {
      qb.andWhere('u.id NOT IN (:...managedUserIds)', { managedUserIds });
    }

    if (search) {
      qb.andWhere('u.username ILIKE :search', { search: `%${search}%` });
    }

    return qb.orderBy('u.username', 'ASC').getRawMany();
  }

  @ApiOperation({
    summary: 'Assign a client account to a TR user',
    description: 'Link a client account to the TR via their active TR code.',
  })
  @ApiCreatedResponse({ description: 'Client account assigned successfully' })
  @Post(':id/managed-clients')
  @HttpCode(HttpStatus.CREATED)
  async assignManagedClient(
    @Param('id') userId: string,
    @Body() body: { clientId: string },
  ): Promise<{ success: boolean }> {
    const targetUserId = body.clientId;

    const activeTrCode = await this.findOrCreateActiveTrCode(userId);
    const client = await this.findOrCreateClient(targetUserId);

    // Create direct TrCode → Client link
    try {
      const tccId = await this.idGenerator.generate('TrCodeClient');
      const tccEntity = this.trCodeClientRepo.create({
        id: tccId,
        trCodeId: activeTrCode.id,
        clientId: client.id,
      });
      await this.trCodeClientRepo.save(tccEntity);
    } catch {
      // Skip if already assigned (unique constraint)
    }

    // Also link any existing accounts to the TR code
    const clientAccounts = await this.clientAccountRepo.find({
      where: { clientId: client.id },
      relations: ['account'],
    });

    const linkable = clientAccounts.filter(
      (ca) => ca.account?.deletedAt == null,
    );

    for (const ca of linkable) {
      try {
        const id = await this.idGenerator.generate('TrCodeAccount');
        const entity = this.trCodeAccountRepo.create({
          id,
          trCodeId: activeTrCode.id,
          accountId: ca.accountId,
        });
        await this.trCodeAccountRepo.save(entity);
      } catch {
        // Skip if already assigned (unique constraint)
      }
    }

    return { success: true };
  }

  @ApiOperation({
    summary: 'Remove a client account from a TR user',
    description: 'Unlink a client account from the TR.',
  })
  @ApiNoContentResponse({ description: 'Client account removed successfully' })
  @Delete(':id/managed-clients/:clientId')
  @HttpCode(HttpStatus.NO_CONTENT)
  async removeManagedClient(
    @Param('id') userId: string,
    @Param('clientId') clientId: string,
  ): Promise<void> {
    // Find the TR's active TR codes
    const activeTrCodes = await this.trCodeRepo
      .createQueryBuilder('tc')
      .innerJoin('tc.agent', 'ag')
      .where('ag.userId = :userId', { userId })
      .andWhere('tc.status = :status', { status: EntityStatus.ACTIVE })
      .andWhere('ag.deletedAt IS NULL')
      .getMany();

    if (activeTrCodes.length === 0) return;

    const trCodeIds = activeTrCodes.map((tc) => tc.id);

    // Delete direct TrCode → Client link
    await this.trCodeClientRepo
      .createQueryBuilder()
      .delete()
      .from(TrCodeClientEntity)
      .where('trCodeId IN (:...trCodeIds)', { trCodeIds })
      .andWhere('clientId = :clientId', { clientId })
      .execute();

    // Delete matching tr_code_accounts (if any)
    const clientAccounts = await this.clientAccountRepo.find({
      where: { clientId },
    });

    if (clientAccounts.length > 0) {
      const accountIds = clientAccounts.map((ca) => ca.accountId);
      await this.trCodeAccountRepo
        .createQueryBuilder()
        .delete()
        .from(TrCodeAccountEntity)
        .where('trCodeId IN (:...trCodeIds)', { trCodeIds })
        .andWhere('accountId IN (:...accountIds)', { accountIds })
        .execute();
    }
  }

  @ApiOperation({
    summary: 'Get user by ID (CQRS)',
    description:
      'Retrieve a specific user by their ID. ' +
      'Includes related Agent/Client/Account information.',
  })
  @ApiOkResponse({
    type: () => UserResponseDto,
    description: 'The user with relations',
  })
  @Get(':id')
  @HttpCode(HttpStatus.OK)
  async findOne(@Param('id') id: string): Promise<UserResponseDto | null> {
    const result: GetUserResult | null = await this.queryBus.execute(
      new GetUserQuery(id),
    );
    return result ? UserResponseDto.fromUserWithRelations(result) : null;
  }

  @ApiOperation({
    summary: 'Update user (CQRS)',
    description: 'Update an existing user using CommandBus.',
  })
  @ApiOkResponse({
    type: () => UserResponseDto,
    description: 'The updated user',
  })
  @Patch(':id')
  @HttpCode(HttpStatus.OK)
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateUserDto,
  ): Promise<UserResponseDto> {
    const result: UpdateUserResult = await this.commandBus.execute(
      new UpdateUserCommand(
        id,
        dto.username,
        dto.password,
        dto.roleId,
        dto.firstName,
        dto.lastName,
      ),
    );

    return UserResponseDto.fromUser(result.user);
  }

  @ApiOperation({
    summary: 'Delete user (CQRS)',
    description:
      'Soft delete a user and cascade soft-delete related entities. ' +
      'For Agent roles: soft-deletes Agent and their Accounts. ' +
      'For Client roles: soft-deletes Client, ClientAccounts, and Accounts.',
  })
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(@Param('id') id: string): Promise<void> {
    await this.commandBus.execute(new DeleteUserCommand(id));
  }

  private async findOrCreateActiveTrCode(
    userId: string,
  ): Promise<TrCodeEntity> {
    const existing = await this.trCodeRepo
      .createQueryBuilder('tc')
      .innerJoin('tc.agent', 'ag')
      .where('ag.userId = :userId', { userId })
      .andWhere('tc.status = :status', { status: EntityStatus.ACTIVE })
      .andWhere('ag.deletedAt IS NULL')
      .getOne();

    if (existing) {
      return existing;
    }

    // Look up the TR user
    const [trUser] = await this.clientRepo.manager.query(
      `SELECT id, username, "firstName", "lastName" FROM users WHERE id = $1 AND "deletedAt" IS NULL`,
      [userId],
    );
    if (!trUser) {
      throw new NotFoundException('TR user not found');
    }

    // Create agent for this TR user
    const agentId = await this.idGenerator.generate('Agent');
    const agentName =
      trUser.firstName && trUser.lastName
        ? `${trUser.firstName} ${trUser.lastName}`
        : trUser.username;

    await this.clientRepo.manager.query(
      `INSERT INTO agents (id, branch_id, name, user_id, trade_source, created_at, updated_at)
         VALUES ($1, (SELECT id FROM branches LIMIT 1), $2, $3, 'internal', NOW(), NOW())`,
      [agentId, agentName, userId],
    );

    // Create TR code for this agent
    const trCodeId = await this.idGenerator.generate('TrCode');
    const trCodeNum = trCodeId.replace('TRC-', 'TR');

    const trCode = this.trCodeRepo.create({
      id: trCodeId,
      agentId,
      code: trCodeNum,
      status: EntityStatus.ACTIVE,
    } as DeepPartial<TrCodeEntity>);
    await this.trCodeRepo.save(trCode);

    return trCode;
  }

  private async findOrCreateClient(
    targetUserId: string,
  ): Promise<ClientEntity> {
    const existing = await this.clientRepo.findOne({
      where: { userId: targetUserId },
    });

    if (existing) {
      return existing;
    }

    const clientId = await this.idGenerator.generate('Client');
    const [targetUser] = await this.clientRepo.manager.query(
      `SELECT id, username, "firstName", "lastName" FROM users WHERE id = $1 AND "deletedAt" IS NULL`,
      [targetUserId],
    );

    if (!targetUser) {
      throw new NotFoundException('Target user not found');
    }

    const clientName =
      targetUser.firstName && targetUser.lastName
        ? `${targetUser.firstName} ${targetUser.lastName}`
        : targetUser.username;

    const client = this.clientRepo.create({
      id: clientId,
      userId: targetUserId,
      name: clientName,
      status: EntityStatus.ACTIVE,
    } as DeepPartial<ClientEntity>);
    await this.clientRepo.save(client);

    return client;
  }

  private parseFile(file: Express.Multer.File): Array<{
    username: string;
    password?: string;
    roleId?: string;
    firstName?: string;
    lastName?: string;
    companyId: string;
    contactId?: string;
  }> {
    return parseUploadedFile(file);
  }
}
