import { NotFoundException } from '@nestjs/common';
import { GetClientByIdHandler } from '@core/application/client/queries/get-client-by-id/get-client-by-id.handler';
import { GetClientByIdQuery } from '@core/application/client/queries/get-client-by-id/get-client-by-id.query';
import { ClientRepository } from '@persistence/repositories/abstracts';
import { EntityStatus } from '@persistence/entities';
import { createMockClientRepository } from '@test/helpers';

describe('GetClientByIdHandler', () => {
  let handler: GetClientByIdHandler;
  let clientRepository: jest.Mocked<ClientRepository>;

  const mockClient = {
    id: 'CLT-00000001',
    name: 'John Doe',
    shortName: 'JD',
    nric: 'S1234567A',
    gender: 'Male',
    dateOfBirth: new Date('1990-01-01'),
    status: EntityStatus.ACTIVE,
    userId: 'USR-00000001',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(() => {
    clientRepository = createMockClientRepository();
    handler = new GetClientByIdHandler(clientRepository);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('execute', () => {
    it('should return client when found', async () => {
      clientRepository.findById.mockResolvedValue(mockClient as any);

      const query = new GetClientByIdQuery('CLT-00000001');
      const result = await handler.execute(query);

      expect(result).toEqual(mockClient);
      expect(clientRepository.findById).toHaveBeenCalledWith('CLT-00000001');
    });

    it('should throw NotFoundException when client not found', async () => {
      clientRepository.findById.mockResolvedValue(null);

      const query = new GetClientByIdQuery('CLT-99999999');

      await expect(handler.execute(query)).rejects.toThrow(NotFoundException);
      await expect(handler.execute(query)).rejects.toThrow(
        "Client with id 'CLT-99999999' not found",
      );
    });

    it('should propagate repository errors', async () => {
      clientRepository.findById.mockRejectedValue(
        new Error('Database connection failed'),
      );

      const query = new GetClientByIdQuery('CLT-00000001');

      await expect(handler.execute(query)).rejects.toThrow(
        'Database connection failed',
      );
    });
  });
});
