import { Injectable, NotFoundException } from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { ClientRepository } from '@persistence/repositories/abstracts';
import type { ClientEntity } from '@persistence/entities';
import { GetClientByIdQuery } from './get-client-by-id.query';

@Injectable()
@QueryHandler(GetClientByIdQuery)
export class GetClientByIdHandler
  implements IQueryHandler<GetClientByIdQuery, ClientEntity>
{
  constructor(private readonly clientRepository: ClientRepository) {}

  async execute(query: GetClientByIdQuery): Promise<ClientEntity> {
    const client = await this.clientRepository.findById(query.id);
    if (!client) {
      throw new NotFoundException(`Client with id '${query.id}' not found`);
    }
    return client;
  }
}
