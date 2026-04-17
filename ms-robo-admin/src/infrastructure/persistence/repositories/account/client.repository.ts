import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ClientEntity, EntityStatus } from '@persistence/entities';
import type { PaginatedResult } from '@shared/types/pagination.type';
import { ClientRepository } from '../abstracts/account.repository';

@Injectable()
export class ClientRelationalRepository implements ClientRepository {
  constructor(
    @InjectRepository(ClientEntity)
    private readonly repository: Repository<ClientEntity>,
  ) {}

  async findById(id: string): Promise<ClientEntity | null> {
    return this.repository.findOne({
      where: { id },
    });
  }

  async findByName(name: string): Promise<ClientEntity | null> {
    return this.repository.findOne({
      where: { name },
    });
  }

  async findByNric(nric: string): Promise<ClientEntity | null> {
    return this.repository.findOne({
      where: { nric },
    });
  }

  async findByUser(userId: string): Promise<ClientEntity | null> {
    return this.repository.findOne({
      where: { userId },
    });
  }

  async findAll(options?: {
    skip?: number;
    take?: number;
  }): Promise<ClientEntity[]> {
    return this.repository.find({
      order: { name: 'ASC' },
      skip: options?.skip,
      take: options?.take,
    });
  }

  async create(data: Partial<ClientEntity>): Promise<ClientEntity> {
    const entity = this.repository.create(data);
    return this.repository.save(entity);
  }

  async update(id: string, data: Partial<ClientEntity>): Promise<ClientEntity> {
    await this.repository.update(id, data);
    const updated = await this.findById(id);
    if (!updated) {
      throw new Error(`Client ${id} not found after update`);
    }
    return updated;
  }

  async softDelete(id: string): Promise<void> {
    await this.repository.softDelete(id);
  }

  private static readonly ALLOWED_SORT_COLUMNS = new Set([
    'createdAt',
    'name',
    'shortName',
    'status',
    'id',
  ]);

  async findWithFilters(
    filters: { search?: string; status?: EntityStatus },
    options?: {
      page?: number;
      limit?: number;
      sortBy?: string;
      sortOrder?: 'ASC' | 'DESC';
    },
  ): Promise<PaginatedResult<ClientEntity>> {
    const page = options?.page ?? 1;
    const limit = options?.limit ?? 20;
    const sortBy = ClientRelationalRepository.ALLOWED_SORT_COLUMNS.has(
      options?.sortBy ?? '',
    )
      ? options!.sortBy!
      : 'createdAt';
    const sortOrder = options?.sortOrder ?? 'DESC';

    const qb = this.repository.createQueryBuilder('client');

    if (filters.search) {
      qb.andWhere(
        '(client.name ILIKE :search OR client.shortName ILIKE :search OR client.nric ILIKE :search)',
        { search: `%${filters.search}%` },
      );
    }

    if (filters.status) {
      qb.andWhere('client.status = :status', { status: filters.status });
    }

    qb.orderBy(`client.${sortBy}`, sortOrder)
      .skip((page - 1) * limit)
      .take(limit);

    const [data, total] = await qb.getManyAndCount();

    return {
      data,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      hasNextPage: page < Math.ceil(total / limit),
      hasPreviousPage: page > 1,
    };
  }
}
