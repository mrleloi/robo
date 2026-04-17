import { ForbiddenException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  AgentEntity,
  TrCodeAccountEntity,
  TrCodeClientEntity,
  ClientAccountEntity,
  EntityStatus,
} from '@persistence/entities';
import { RoleEnum } from '@persistence/entities/enums/role.enum';

@Injectable()
export class TrAccessService {
  constructor(
    @InjectRepository(AgentEntity)
    private readonly agentRepo: Repository<AgentEntity>,
    @InjectRepository(TrCodeAccountEntity)
    private readonly trCodeAccountRepo: Repository<TrCodeAccountEntity>,
    @InjectRepository(TrCodeClientEntity)
    private readonly trCodeClientRepo: Repository<TrCodeClientEntity>,
    @InjectRepository(ClientAccountEntity)
    private readonly clientAccountRepo: Repository<ClientAccountEntity>,
  ) {}

  /**
   * Validates that a TR user manages the target client user.
   * Checks via direct TrCodeClient link.
   */
  async validateTrManagesClient(
    trUserId: string,
    targetUserId: string,
  ): Promise<void> {
    const result = await this.trCodeClientRepo
      .createQueryBuilder('tcc')
      .innerJoin('tcc.trCode', 'tc')
      .innerJoin('tc.agent', 'ag')
      .innerJoin('tcc.client', 'c')
      .where('ag.userId = :trUserId', { trUserId })
      .andWhere('c.userId = :targetUserId', { targetUserId })
      .andWhere('tc.status = :status', { status: EntityStatus.ACTIVE })
      .andWhere('ag.deletedAt IS NULL')
      .andWhere('c.deletedAt IS NULL')
      .limit(1)
      .getCount();

    if (result === 0) {
      throw new ForbiddenException(
        "You do not have permission to access this client's data",
      );
    }
  }

  /**
   * Resolves the effective userId for a request.
   * If queryUserId is provided and different from the authenticated user,
   * validates that the authenticated user is a TR who manages the target client.
   */
  async resolveUserId(req: any, queryUserId?: string): Promise<string> {
    if (!queryUserId || queryUserId === req.user.id) {
      return req.user.id;
    }

    const role = req.user.role;
    if (role !== RoleEnum.TradingRepresentative) {
      throw new ForbiddenException(
        'Only trading representatives can view client data',
      );
    }

    await this.validateTrManagesClient(req.user.id, queryUserId);

    return queryUserId;
  }

  /**
   * Returns all accounts managed by a TR user with client info,
   * plus clients without accounts (from tr_code_clients).
   */
  async getManagedAccounts(trUserId: string): Promise<
    {
      id: string;
      name: string | null;
      status: string;
      userId: string | null;
      clientName: string | null;
      username: string | null;
    }[]
  > {
    // Get accounts via TrCodeAccount chain
    const accountRows = await this.trCodeAccountRepo
      .createQueryBuilder('tca')
      .innerJoin('tca.trCode', 'tc')
      .innerJoin('tc.agent', 'ag')
      .innerJoin('tca.account', 'a')
      .leftJoin(ClientAccountEntity, 'ca', 'ca.accountId = a.id')
      .leftJoin('ca.client', 'c')
      .leftJoin('c.user', 'u')
      .select([
        'DISTINCT a.id AS "id"',
        'a.name AS "name"',
        'a.status AS "status"',
        'c.user_id AS "userId"',
        'c.name AS "clientName"',
        'u.username AS "username"',
      ])
      .where('ag.userId = :trUserId', { trUserId })
      .andWhere('tc.status = :status', { status: EntityStatus.ACTIVE })
      .andWhere('ag.deletedAt IS NULL')
      .andWhere('a.deletedAt IS NULL')
      .orderBy('c.name', 'ASC')
      .getRawMany();

    // Get clients without accounts from TrCodeClient
    // These are clients assigned to this TR but who have no linked accounts
    const userIdsWithAccounts = new Set(
      accountRows.map((r) => r.userId).filter(Boolean),
    );

    const allManagedClients = await this.trCodeClientRepo
      .createQueryBuilder('tcc')
      .innerJoin('tcc.trCode', 'tc')
      .innerJoin('tc.agent', 'ag')
      .innerJoin('tcc.client', 'c')
      .leftJoin('c.user', 'u')
      .select([
        'c.id AS "clientId"',
        'c.user_id AS "userId"',
        'c.name AS "clientName"',
        'c.status AS "status"',
        'u.username AS "username"',
      ])
      .where('ag.userId = :trUserId', { trUserId })
      .andWhere('tc.status = :status', { status: EntityStatus.ACTIVE })
      .andWhere('ag.deletedAt IS NULL')
      .andWhere('c.deletedAt IS NULL')
      .getRawMany();

    // Add clients without accounts as virtual entries
    for (const client of allManagedClients) {
      if (client.userId && !userIdsWithAccounts.has(client.userId)) {
        accountRows.push({
          id: client.clientId,
          name: client.clientName,
          status: client.status,
          userId: client.userId,
          clientName: client.clientName,
          username: client.username,
        });
      }
    }

    return accountRows;
  }
}
