import { GetTrCodesHandler } from '@core/application/trading/queries/get-tr-codes/get-tr-codes.handler';
import { GetTrCodesQuery } from '@core/application/trading/queries/get-tr-codes/get-tr-codes.query';
import { TrCodeRepository } from '@persistence/repositories/abstracts/tr-code.repository';
import { AgentRepository } from '@persistence/repositories/abstracts/organization.repository';
import { TrAgentNotFoundError } from '@core/domain/trading/errors';

describe('GetTrCodesHandler', () => {
  let handler: GetTrCodesHandler;
  let trCodeRepo: jest.Mocked<TrCodeRepository>;
  let agentRepo: jest.Mocked<AgentRepository>;

  beforeEach(() => {
    trCodeRepo = {
      findById: jest.fn(),
      findByAgentId: jest.fn(),
      findByCode: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    } as unknown as jest.Mocked<TrCodeRepository>;

    agentRepo = {
      findById: jest.fn(),
      findByName: jest.fn(),
      findByBranch: jest.fn(),
      findByUser: jest.fn(),
      findAll: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      softDelete: jest.fn(),
    } as unknown as jest.Mocked<AgentRepository>;

    handler = new GetTrCodesHandler(trCodeRepo, agentRepo);
  });

  it('should return TR codes with account counts', async () => {
    agentRepo.findByUser.mockResolvedValue({ id: 'AGENT-001' } as any);
    trCodeRepo.findByAgentId.mockResolvedValue([
      {
        id: 'TC-001',
        code: 'TR001',
        name: 'Code One',
        status: 'ACTIVE',
        trCodeAccounts: [{ id: 'TCA-1' }, { id: 'TCA-2' }],
      } as any,
      {
        id: 'TC-002',
        code: 'TR002',
        name: 'Code Two',
        status: 'ACTIVE',
        trCodeAccounts: [],
      } as any,
    ]);

    const query = new GetTrCodesQuery('USER-001');
    const result = await handler.execute(query);

    expect(result).toHaveLength(2);
    expect(result[0]).toEqual({
      id: 'TC-001',
      code: 'TR001',
      name: 'Code One',
      status: 'ACTIVE',
      accountCount: 2,
    });
    expect(result[1].accountCount).toBe(0);
  });

  it('should throw TrAgentNotFoundError when agent not found', async () => {
    agentRepo.findByUser.mockResolvedValue(null);

    const query = new GetTrCodesQuery('USER-999');

    await expect(handler.execute(query)).rejects.toThrow(TrAgentNotFoundError);
  });

  it('should handle TR codes with null trCodeAccounts', async () => {
    agentRepo.findByUser.mockResolvedValue({ id: 'AGENT-001' } as any);
    trCodeRepo.findByAgentId.mockResolvedValue([
      {
        id: 'TC-001',
        code: 'TR001',
        name: null,
        status: 'INACTIVE',
        trCodeAccounts: null,
      } as any,
    ]);

    const query = new GetTrCodesQuery('USER-001');
    const result = await handler.execute(query);

    expect(result[0].accountCount).toBe(0);
    expect(result[0].name).toBeNull();
  });
});
