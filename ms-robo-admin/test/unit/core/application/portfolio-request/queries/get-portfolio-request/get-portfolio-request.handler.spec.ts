import { GetPortfolioRequestHandler } from '@core/application/portfolio-request/queries/get-portfolio-request/get-portfolio-request.handler';
import { GetPortfolioRequestQuery } from '@core/application/portfolio-request/queries/get-portfolio-request/get-portfolio-request.query';
import {
  AccountRequestStatus,
  AccountRequestType,
} from '@persistence/entities/enums';
import { PortfolioRequestNotFoundError } from '@core/domain/portfolio-request/errors';
import type { PortfolioRequestRepositoryPort } from '@core/application/portfolio-request/ports';
import { createMockPortfolioRequestRepository } from '@test/helpers';

describe('GetPortfolioRequestHandler', () => {
  let handler: GetPortfolioRequestHandler;
  let repository: jest.Mocked<PortfolioRequestRepositoryPort>;

  const mockRequest = {
    id: 'REQ-00000001',
    accountId: 'ACC-00000001',
    requesterId: 'USR-00000001',
    requestType: AccountRequestType.PORTFOLIO_ASSIGNMENT,
    status: AccountRequestStatus.PENDING_APPROVAL,
    requestDate: new Date('2024-01-15'),
    details: {
      portfolioTemplateId: 'TPL-00000001',
      targetUserId: 'USR-00000002',
    },
    createdAt: new Date('2024-01-15'),
    updatedAt: new Date('2024-01-15'),
  };

  beforeEach(() => {
    repository = createMockPortfolioRequestRepository();

    handler = new GetPortfolioRequestHandler(repository);
  });

  describe('execute', () => {
    it('should return portfolio request successfully', async () => {
      // Arrange
      const query = new GetPortfolioRequestQuery('REQ-00000001');

      repository.findById.mockResolvedValue(mockRequest as any);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result).toBeDefined();
      expect(result.id).toBe('REQ-00000001');
      expect(result.accountId).toBe('ACC-00000001');
      expect(result.requestType).toBe(AccountRequestType.PORTFOLIO_ASSIGNMENT);
      expect(result.status).toBe(AccountRequestStatus.PENDING_APPROVAL);
    });

    it('should throw PortfolioRequestNotFoundError when request does not exist', async () => {
      // Arrange
      const query = new GetPortfolioRequestQuery('REQ-99999999');

      repository.findById.mockResolvedValue(null);

      // Act & Assert
      await expect(handler.execute(query)).rejects.toThrow(
        PortfolioRequestNotFoundError,
      );
    });

    it('should call repository with correct id', async () => {
      // Arrange
      const query = new GetPortfolioRequestQuery('REQ-00000001');

      repository.findById.mockResolvedValue(mockRequest as any);

      // Act
      await handler.execute(query);

      // Assert
      expect(repository.findById).toHaveBeenCalledWith('REQ-00000001');
    });

    it('should return request with details', async () => {
      // Arrange
      const query = new GetPortfolioRequestQuery('REQ-00000001');

      repository.findById.mockResolvedValue(mockRequest as any);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.details).toEqual({
        portfolioTemplateId: 'TPL-00000001',
        targetUserId: 'USR-00000002',
      });
    });
  });
});
