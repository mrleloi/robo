import { CreateTrPortfolioRequestHandler } from '@core/application/trading/commands/create-tr-portfolio-request/create-tr-portfolio-request.handler';
import { CreateTrPortfolioRequestCommand } from '@core/application/trading/commands/create-tr-portfolio-request/create-tr-portfolio-request.command';
import { CreateTrPortfolioRequestResult } from '@core/application/trading/commands/create-tr-portfolio-request/create-tr-portfolio-request.result';
import { TrCodeAccountRepository } from '@persistence/repositories/abstracts/tr-code-account.repository';
import { AgentRepository } from '@persistence/repositories/abstracts/organization.repository';
import {
  TrAgentNotFoundError,
  TrAccountAccessDeniedError,
  TrPendingRequestExistsError,
} from '@core/domain/trading/errors';
import { AccountRequestStatus } from '@persistence/entities/enums';
import { createMockPortfolioRequestRepository } from '@test/helpers';

describe('CreateTrPortfolioRequestHandler', () => {
  let handler: CreateTrPortfolioRequestHandler;
  let trCodeAccountRepo: jest.Mocked<TrCodeAccountRepository>;
  let agentRepo: jest.Mocked<AgentRepository>;
  let portfolioRequestRepo: ReturnType<
    typeof createMockPortfolioRequestRepository
  >;

  const mockAgent = { id: 'AGENT-001', name: 'Agent One' };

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

    portfolioRequestRepo = createMockPortfolioRequestRepository();

    handler = new CreateTrPortfolioRequestHandler(
      trCodeAccountRepo,
      agentRepo,
      portfolioRequestRepo,
    );
  });

  it('should create portfolio request successfully', async () => {
    const command = new CreateTrPortfolioRequestCommand(
      'USER-001',
      'ACC-001',
      'PORT-001',
      'Risk rebalancing',
      'admin',
      '127.0.0.1',
    );

    agentRepo.findByUser.mockResolvedValue(mockAgent as any);
    trCodeAccountRepo.findAccountsByAgentId.mockResolvedValue([
      { id: 'ACC-001' } as any,
      { id: 'ACC-002' } as any,
    ]);
    portfolioRequestRepo.hasPendingRequest.mockResolvedValue(false);
    const mockRequest = {
      id: 'REQ-001',
      status: AccountRequestStatus.PENDING_USER_CONFIRMATION,
    };
    portfolioRequestRepo.create.mockResolvedValue(mockRequest as any);

    const result = await handler.execute(command);

    expect(result).toBeInstanceOf(CreateTrPortfolioRequestResult);
    expect(result.request).toBe(mockRequest);
    expect(portfolioRequestRepo.create).toHaveBeenCalledWith(
      expect.objectContaining({
        accountId: 'ACC-001',
        requesterId: 'USER-001',
        status: AccountRequestStatus.PENDING_USER_CONFIRMATION,
      }),
    );
  });

  it('should throw TrAgentNotFoundError when agent not found', async () => {
    const command = new CreateTrPortfolioRequestCommand(
      'USER-999',
      'ACC-001',
      'PORT-001',
    );

    agentRepo.findByUser.mockResolvedValue(null);

    await expect(handler.execute(command)).rejects.toThrow(
      TrAgentNotFoundError,
    );
  });

  it('should throw TrAccountAccessDeniedError when account not managed', async () => {
    const command = new CreateTrPortfolioRequestCommand(
      'USER-001',
      'ACC-999',
      'PORT-001',
    );

    agentRepo.findByUser.mockResolvedValue(mockAgent as any);
    trCodeAccountRepo.findAccountsByAgentId.mockResolvedValue([
      { id: 'ACC-001' } as any,
    ]);

    await expect(handler.execute(command)).rejects.toThrow(
      TrAccountAccessDeniedError,
    );
  });

  it('should throw TrPendingRequestExistsError when pending request exists', async () => {
    const command = new CreateTrPortfolioRequestCommand(
      'USER-001',
      'ACC-001',
      'PORT-001',
    );

    agentRepo.findByUser.mockResolvedValue(mockAgent as any);
    trCodeAccountRepo.findAccountsByAgentId.mockResolvedValue([
      { id: 'ACC-001' } as any,
    ]);
    portfolioRequestRepo.hasPendingRequest.mockResolvedValue(true);

    await expect(handler.execute(command)).rejects.toThrow(
      TrPendingRequestExistsError,
    );
  });
});
