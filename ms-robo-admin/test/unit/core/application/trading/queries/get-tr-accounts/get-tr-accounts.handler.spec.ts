import { GetTrAccountsHandler } from '@core/application/trading/queries/get-tr-accounts/get-tr-accounts.handler';
import { GetTrAccountsQuery } from '@core/application/trading/queries/get-tr-accounts/get-tr-accounts.query';
import { TrCodeAccountRepository } from '@persistence/repositories/abstracts/tr-code-account.repository';
import { AgentRepository } from '@persistence/repositories/abstracts/organization.repository';
import { TrAgentNotFoundError } from '@core/domain/trading/errors';

describe('GetTrAccountsHandler', () => {
  let handler: GetTrAccountsHandler;
  let trCodeAccountRepo: jest.Mocked<TrCodeAccountRepository>;
  let agentRepo: jest.Mocked<AgentRepository>;

  beforeEach(() => {
    trCodeAccountRepo = {
      findByTrCodeId: jest.fn(),
      findByAccountId: jest.fn(),
      findAccountsByAgentId: jest.fn(),
      create: jest.fn(),
      delete: jest.fn(),
      deleteByTrCodeAndAccount: jest.fn(),
    } as unknown as jest.Mocked<TrCodeAccountRepository>;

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

    handler = new GetTrAccountsHandler(trCodeAccountRepo, agentRepo);
  });

  it('should return accounts for the TR user', async () => {
    const mockAgent = { id: 'AGENT-001' };
    const mockAccounts = [
      { id: 'ACC-001', name: 'Account 1' },
      { id: 'ACC-002', name: 'Account 2' },
    ];

    agentRepo.findByUser.mockResolvedValue(mockAgent as any);
    trCodeAccountRepo.findAccountsByAgentId.mockResolvedValue(
      mockAccounts as any,
    );

    const query = new GetTrAccountsQuery('USER-001');
    const result = await handler.execute(query);

    expect(result).toHaveLength(2);
    expect(result[0].id).toBe('ACC-001');
    expect(agentRepo.findByUser).toHaveBeenCalledWith('USER-001');
    expect(trCodeAccountRepo.findAccountsByAgentId).toHaveBeenCalledWith(
      'AGENT-001',
    );
  });

  it('should throw TrAgentNotFoundError when agent not found', async () => {
    agentRepo.findByUser.mockResolvedValue(null);

    const query = new GetTrAccountsQuery('USER-999');

    await expect(handler.execute(query)).rejects.toThrow(TrAgentNotFoundError);
  });

  it('should return empty array when no accounts managed', async () => {
    agentRepo.findByUser.mockResolvedValue({ id: 'AGENT-001' } as any);
    trCodeAccountRepo.findAccountsByAgentId.mockResolvedValue([]);

    const query = new GetTrAccountsQuery('USER-001');
    const result = await handler.execute(query);

    expect(result).toHaveLength(0);
  });
});
