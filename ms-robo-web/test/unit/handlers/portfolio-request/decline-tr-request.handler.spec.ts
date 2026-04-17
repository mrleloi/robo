import { DeclineTrRequestHandler } from '@core/application/portfolio-request/commands/decline-tr-request/decline-tr-request.handler';
import { DeclineTrRequestCommand } from '@core/application/portfolio-request/commands/decline-tr-request/decline-tr-request.command';
import { AccountRequestStatus } from '@persistence/entities/enums';
import {
  PortfolioRequestNotFoundError,
  PortfolioRequestInvalidStatusTransitionError,
  UnauthorizedConfirmationError,
} from '@core/domain/portfolio-request/errors';

describe('DeclineTrRequestHandler', () => {
  let handler: DeclineTrRequestHandler;
  let portfolioRequestRepo: any;

  beforeEach(() => {
    portfolioRequestRepo = {
      findById: jest.fn(),
      update: jest.fn(),
    };
    handler = new DeclineTrRequestHandler(portfolioRequestRepo);
  });

  it('should throw PortfolioRequestNotFoundError when request not found', async () => {
    portfolioRequestRepo.findById.mockResolvedValue(null);

    const command = new DeclineTrRequestCommand('req-1', 'user-1');

    await expect(handler.execute(command)).rejects.toThrow(
      PortfolioRequestNotFoundError,
    );
  });

  it('should throw PortfolioRequestInvalidStatusTransitionError when status is not PENDING_USER_CONFIRMATION', async () => {
    portfolioRequestRepo.findById.mockResolvedValue({
      id: 'req-1',
      status: AccountRequestStatus.PENDING_APPROVAL,
      details: { targetUserId: 'user-1' },
    });

    const command = new DeclineTrRequestCommand('req-1', 'user-1');

    await expect(handler.execute(command)).rejects.toThrow(
      PortfolioRequestInvalidStatusTransitionError,
    );
  });

  it('should throw UnauthorizedConfirmationError when user is not the target user', async () => {
    portfolioRequestRepo.findById.mockResolvedValue({
      id: 'req-1',
      status: AccountRequestStatus.PENDING_USER_CONFIRMATION,
      details: { targetUserId: 'other-user' },
    });

    const command = new DeclineTrRequestCommand('req-1', 'user-1');

    await expect(handler.execute(command)).rejects.toThrow(
      UnauthorizedConfirmationError,
    );
  });

  it('should successfully decline request and update to REJECTED status', async () => {
    const mockRequest = {
      id: 'req-1',
      status: AccountRequestStatus.PENDING_USER_CONFIRMATION,
      details: { targetUserId: 'user-1' },
    };
    const updatedRequest = {
      ...mockRequest,
      status: AccountRequestStatus.REJECTED,
      rejectionReason: 'Not interested',
    };

    portfolioRequestRepo.findById.mockResolvedValue(mockRequest);
    portfolioRequestRepo.update.mockResolvedValue(updatedRequest);

    const command = new DeclineTrRequestCommand(
      'req-1',
      'user-1',
      'Not interested',
      'user-1',
      '127.0.0.1',
    );
    const result = await handler.execute(command);

    expect(portfolioRequestRepo.update).toHaveBeenCalledWith('req-1', {
      status: AccountRequestStatus.REJECTED,
      rejectionReason: 'Not interested',
      updatedBy: 'user-1',
      updatedIp: '127.0.0.1',
    });
    expect(result.request).toEqual(updatedRequest);
    expect(result.reason).toBe('Not interested');
  });

  it('should use default rejection reason when no reason provided', async () => {
    const mockRequest = {
      id: 'req-1',
      status: AccountRequestStatus.PENDING_USER_CONFIRMATION,
      details: { targetUserId: 'user-1' },
    };

    portfolioRequestRepo.findById.mockResolvedValue(mockRequest);
    portfolioRequestRepo.update.mockResolvedValue({
      ...mockRequest,
      status: AccountRequestStatus.REJECTED,
    });

    const command = new DeclineTrRequestCommand('req-1', 'user-1');
    await handler.execute(command);

    expect(portfolioRequestRepo.update).toHaveBeenCalledWith('req-1', {
      status: AccountRequestStatus.REJECTED,
      rejectionReason: 'Declined by client',
      updatedBy: 'user-1',
      updatedIp: undefined,
    });
  });
});
