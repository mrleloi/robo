import { UpdateClientRiskProfileHandler } from '@core/application/questionnaire/commands/update-client-risk-profile/update-client-risk-profile.handler';
import { UpdateClientRiskProfileCommand } from '@core/application/questionnaire/commands/update-client-risk-profile/update-client-risk-profile.command';
import { UpdateClientRiskProfileResult } from '@core/application/questionnaire/commands/update-client-risk-profile/update-client-risk-profile.result';
import {
  SubmissionNotFoundError,
  InvalidRiskProfileTypeError,
} from '@core/domain/questionnaire/errors';
import { RiskLevel } from '@persistence/entities/enums/holdings.enum';
import { createMockLogger } from '@test/helpers';

describe('UpdateClientRiskProfileHandler', () => {
  let handler: UpdateClientRiskProfileHandler;
  let submissionRepository: any;
  let portfolioRepository: any;
  let logger: any;

  const mockSubmission = {
    id: 'sub-123',
    userId: 'client-user-1',
    questionGoal: 'RISK_PROFILE',
    portfolioId: 'portfolio-1',
    answerDate: new Date(),
  };

  const mockPortfolio = {
    id: 'portfolio-1',
    companyId: 'company-1',
    riskLevel: RiskLevel.LOW,
    name: 'Portfolio - low',
  };

  beforeEach(() => {
    submissionRepository = {
      findByUserAndGoal: jest.fn(),
      update: jest.fn(),
    };

    portfolioRepository = {
      findById: jest.fn(),
      update: jest.fn(),
    };

    logger = createMockLogger();

    handler = new UpdateClientRiskProfileHandler(
      submissionRepository,
      portfolioRepository,
      logger,
    );
  });

  describe('execute - success: upgrade risk level', () => {
    it('should upgrade risk level from LOW to MEDIUM (CONSERVATIVE to BALANCED)', async () => {
      submissionRepository.findByUserAndGoal.mockResolvedValue([
        mockSubmission,
      ]);
      portfolioRepository.findById.mockResolvedValue(mockPortfolio);
      portfolioRepository.update.mockResolvedValue({
        ...mockPortfolio,
        riskLevel: RiskLevel.MEDIUM,
      });

      const command = new UpdateClientRiskProfileCommand(
        'client-user-1',
        'BALANCED',
        'Admin decision',
        'admin-1',
      );

      const result = await handler.execute(command);

      expect(result).toBeInstanceOf(UpdateClientRiskProfileResult);
      expect(portfolioRepository.update).toHaveBeenCalledWith('portfolio-1', {
        riskLevel: RiskLevel.MEDIUM,
        updatedBy: 'admin-1',
      });
    });

    it('should upgrade risk level from LOW to HIGH (CONSERVATIVE to AGGRESSIVE)', async () => {
      submissionRepository.findByUserAndGoal.mockResolvedValue([
        mockSubmission,
      ]);
      portfolioRepository.findById.mockResolvedValue(mockPortfolio);
      portfolioRepository.update.mockResolvedValue({
        ...mockPortfolio,
        riskLevel: RiskLevel.HIGH,
      });

      const command = new UpdateClientRiskProfileCommand(
        'client-user-1',
        'AGGRESSIVE',
        'Admin decision',
        'admin-1',
      );

      const result = await handler.execute(command);

      expect(result).toBeInstanceOf(UpdateClientRiskProfileResult);
      expect(portfolioRepository.update).toHaveBeenCalledWith('portfolio-1', {
        riskLevel: RiskLevel.HIGH,
        updatedBy: 'admin-1',
      });
    });

    it('should upgrade risk level from MEDIUM to HIGH (BALANCED to AGGRESSIVE)', async () => {
      submissionRepository.findByUserAndGoal.mockResolvedValue([
        mockSubmission,
      ]);
      portfolioRepository.findById.mockResolvedValue({
        ...mockPortfolio,
        riskLevel: RiskLevel.MEDIUM,
      });
      portfolioRepository.update.mockResolvedValue({
        ...mockPortfolio,
        riskLevel: RiskLevel.HIGH,
      });

      const command = new UpdateClientRiskProfileCommand(
        'client-user-1',
        'AGGRESSIVE',
        'Admin decision',
        'admin-1',
      );

      const result = await handler.execute(command);

      expect(result).toBeInstanceOf(UpdateClientRiskProfileResult);
    });
  });

  describe('execute - success: risk level downgrade now allowed', () => {
    it('should allow downgrade from HIGH to MEDIUM (AGGRESSIVE to BALANCED)', async () => {
      submissionRepository.findByUserAndGoal.mockResolvedValue([
        mockSubmission,
      ]);
      portfolioRepository.findById.mockResolvedValue({
        ...mockPortfolio,
        riskLevel: RiskLevel.HIGH,
      });
      portfolioRepository.update.mockResolvedValue({
        ...mockPortfolio,
        riskLevel: RiskLevel.MEDIUM,
      });

      const command = new UpdateClientRiskProfileCommand(
        'client-user-1',
        'BALANCED',
        'Admin decision',
        'admin-1',
      );

      const result = await handler.execute(command);

      expect(result).toBeInstanceOf(UpdateClientRiskProfileResult);
      expect(portfolioRepository.update).toHaveBeenCalledWith('portfolio-1', {
        riskLevel: RiskLevel.MEDIUM,
        updatedBy: 'admin-1',
      });
    });
  });

  describe('execute - error: invalid risk profile type', () => {
    it('should throw InvalidRiskProfileTypeError for invalid type', async () => {
      const command = new UpdateClientRiskProfileCommand(
        'client-user-1',
        'INVALID_TYPE',
        'Admin decision',
        'admin-1',
      );

      await expect(handler.execute(command)).rejects.toThrow(
        InvalidRiskProfileTypeError,
      );
    });
  });

  describe('execute - error: no submission found', () => {
    it('should throw SubmissionNotFoundError when no RISK_PROFILE submission', async () => {
      submissionRepository.findByUserAndGoal.mockResolvedValue([]);

      const command = new UpdateClientRiskProfileCommand(
        'client-user-1',
        'AGGRESSIVE',
        'Admin decision',
        'admin-1',
      );

      await expect(handler.execute(command)).rejects.toThrow(
        SubmissionNotFoundError,
      );
    });
  });

  describe('execute - no portfolio linked', () => {
    it('should still mark submission as overridden when no portfolio linked', async () => {
      submissionRepository.findByUserAndGoal.mockResolvedValue([
        { ...mockSubmission, portfolioId: null },
      ]);

      const command = new UpdateClientRiskProfileCommand(
        'client-user-1',
        'AGGRESSIVE',
        'Admin decision',
        'admin-1',
      );

      const result = await handler.execute(command);

      expect(result).toBeInstanceOf(UpdateClientRiskProfileResult);
      expect(submissionRepository.update).toHaveBeenCalledWith('sub-123', {
        userOverride: true,
        updatedBy: 'admin-1',
      });
      expect(portfolioRepository.update).not.toHaveBeenCalled();
    });
  });
});
