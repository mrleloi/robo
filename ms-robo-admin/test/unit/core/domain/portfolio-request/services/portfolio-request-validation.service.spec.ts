import { PortfolioRequestValidationService } from '@core/domain/portfolio-request/services/portfolio-request-validation.service';
import {
  AccountRequestStatus,
  AccountRequestType,
} from '@persistence/entities/enums';
import { RiskLevel } from '@persistence/entities/enums/holdings.enum';
import { RiskProfileType } from '@core/domain/questionnaire/value-objects/risk-profile.vo';
import {
  PortfolioRequestInvalidStatusTransitionError,
  NoPortfolioChangeRequiredError,
  PortfolioMismatchError,
} from '@core/domain/portfolio-request/errors';

describe('PortfolioRequestValidationService', () => {
  describe('validateStatusTransition', () => {
    // Valid transitions
    describe('valid transitions', () => {
      it('should allow DRAFT -> PENDING_APPROVAL', () => {
        expect(() =>
          PortfolioRequestValidationService.validateStatusTransition(
            AccountRequestStatus.DRAFT,
            AccountRequestStatus.PENDING_APPROVAL,
          ),
        ).not.toThrow();
      });

      it('should allow DRAFT -> PENDING_USER_CONFIRMATION', () => {
        expect(() =>
          PortfolioRequestValidationService.validateStatusTransition(
            AccountRequestStatus.DRAFT,
            AccountRequestStatus.PENDING_USER_CONFIRMATION,
          ),
        ).not.toThrow();
      });

      it('should allow DRAFT -> CANCELLED', () => {
        expect(() =>
          PortfolioRequestValidationService.validateStatusTransition(
            AccountRequestStatus.DRAFT,
            AccountRequestStatus.CANCELLED,
          ),
        ).not.toThrow();
      });

      it('should allow PENDING_USER_CONFIRMATION -> APPROVED', () => {
        expect(() =>
          PortfolioRequestValidationService.validateStatusTransition(
            AccountRequestStatus.PENDING_USER_CONFIRMATION,
            AccountRequestStatus.APPROVED,
          ),
        ).not.toThrow();
      });

      it('should allow PENDING_USER_CONFIRMATION -> CANCELLED', () => {
        expect(() =>
          PortfolioRequestValidationService.validateStatusTransition(
            AccountRequestStatus.PENDING_USER_CONFIRMATION,
            AccountRequestStatus.CANCELLED,
          ),
        ).not.toThrow();
      });

      it('should allow PENDING_APPROVAL -> APPROVED', () => {
        expect(() =>
          PortfolioRequestValidationService.validateStatusTransition(
            AccountRequestStatus.PENDING_APPROVAL,
            AccountRequestStatus.APPROVED,
          ),
        ).not.toThrow();
      });

      it('should allow PENDING_APPROVAL -> REJECTED', () => {
        expect(() =>
          PortfolioRequestValidationService.validateStatusTransition(
            AccountRequestStatus.PENDING_APPROVAL,
            AccountRequestStatus.REJECTED,
          ),
        ).not.toThrow();
      });

      it('should allow PENDING_APPROVAL -> CANCELLED', () => {
        expect(() =>
          PortfolioRequestValidationService.validateStatusTransition(
            AccountRequestStatus.PENDING_APPROVAL,
            AccountRequestStatus.CANCELLED,
          ),
        ).not.toThrow();
      });

      it('should allow PROCESSING -> COMPLETED', () => {
        expect(() =>
          PortfolioRequestValidationService.validateStatusTransition(
            AccountRequestStatus.PROCESSING,
            AccountRequestStatus.COMPLETED,
          ),
        ).not.toThrow();
      });

      it('should allow PROCESSING -> FAILED', () => {
        expect(() =>
          PortfolioRequestValidationService.validateStatusTransition(
            AccountRequestStatus.PROCESSING,
            AccountRequestStatus.FAILED,
          ),
        ).not.toThrow();
      });
    });

    // Invalid transitions
    describe('invalid transitions', () => {
      it('should throw for DRAFT -> APPROVED', () => {
        expect(() =>
          PortfolioRequestValidationService.validateStatusTransition(
            AccountRequestStatus.DRAFT,
            AccountRequestStatus.APPROVED,
          ),
        ).toThrow(PortfolioRequestInvalidStatusTransitionError);
      });

      it('should throw for DRAFT -> COMPLETED', () => {
        expect(() =>
          PortfolioRequestValidationService.validateStatusTransition(
            AccountRequestStatus.DRAFT,
            AccountRequestStatus.COMPLETED,
          ),
        ).toThrow(PortfolioRequestInvalidStatusTransitionError);
      });

      it('should throw for PENDING_APPROVAL -> COMPLETED', () => {
        expect(() =>
          PortfolioRequestValidationService.validateStatusTransition(
            AccountRequestStatus.PENDING_APPROVAL,
            AccountRequestStatus.COMPLETED,
          ),
        ).toThrow(PortfolioRequestInvalidStatusTransitionError);
      });

      it('should throw for APPROVED -> PROCESSING', () => {
        expect(() =>
          PortfolioRequestValidationService.validateStatusTransition(
            AccountRequestStatus.APPROVED,
            AccountRequestStatus.PROCESSING,
          ),
        ).toThrow(PortfolioRequestInvalidStatusTransitionError);
      });

      it('should throw for APPROVED -> REJECTED', () => {
        expect(() =>
          PortfolioRequestValidationService.validateStatusTransition(
            AccountRequestStatus.APPROVED,
            AccountRequestStatus.REJECTED,
          ),
        ).toThrow(PortfolioRequestInvalidStatusTransitionError);
      });

      it('should throw for COMPLETED -> any status', () => {
        expect(() =>
          PortfolioRequestValidationService.validateStatusTransition(
            AccountRequestStatus.COMPLETED,
            AccountRequestStatus.APPROVED,
          ),
        ).toThrow(PortfolioRequestInvalidStatusTransitionError);
      });

      it('should throw for REJECTED -> any status', () => {
        expect(() =>
          PortfolioRequestValidationService.validateStatusTransition(
            AccountRequestStatus.REJECTED,
            AccountRequestStatus.APPROVED,
          ),
        ).toThrow(PortfolioRequestInvalidStatusTransitionError);
      });

      it('should throw for CANCELLED -> any status', () => {
        expect(() =>
          PortfolioRequestValidationService.validateStatusTransition(
            AccountRequestStatus.CANCELLED,
            AccountRequestStatus.DRAFT,
          ),
        ).toThrow(PortfolioRequestInvalidStatusTransitionError);
      });

      it('should throw for FAILED -> any status', () => {
        expect(() =>
          PortfolioRequestValidationService.validateStatusTransition(
            AccountRequestStatus.FAILED,
            AccountRequestStatus.PROCESSING,
          ),
        ).toThrow(PortfolioRequestInvalidStatusTransitionError);
      });
    });
  });

  describe('canTransitionTo', () => {
    it('should return true for valid transitions', () => {
      expect(
        PortfolioRequestValidationService.canTransitionTo(
          AccountRequestStatus.DRAFT,
          AccountRequestStatus.PENDING_APPROVAL,
        ),
      ).toBe(true);
    });

    it('should return false for invalid transitions', () => {
      expect(
        PortfolioRequestValidationService.canTransitionTo(
          AccountRequestStatus.DRAFT,
          AccountRequestStatus.COMPLETED,
        ),
      ).toBe(false);
    });
  });

  describe('isFinalStatus', () => {
    it('should return true for COMPLETED', () => {
      expect(
        PortfolioRequestValidationService.isFinalStatus(
          AccountRequestStatus.COMPLETED,
        ),
      ).toBe(true);
    });

    it('should return true for REJECTED', () => {
      expect(
        PortfolioRequestValidationService.isFinalStatus(
          AccountRequestStatus.REJECTED,
        ),
      ).toBe(true);
    });

    it('should return true for CANCELLED', () => {
      expect(
        PortfolioRequestValidationService.isFinalStatus(
          AccountRequestStatus.CANCELLED,
        ),
      ).toBe(true);
    });

    it('should return true for FAILED', () => {
      expect(
        PortfolioRequestValidationService.isFinalStatus(
          AccountRequestStatus.FAILED,
        ),
      ).toBe(true);
    });

    it('should return false for DRAFT', () => {
      expect(
        PortfolioRequestValidationService.isFinalStatus(
          AccountRequestStatus.DRAFT,
        ),
      ).toBe(false);
    });

    it('should return false for PENDING_APPROVAL', () => {
      expect(
        PortfolioRequestValidationService.isFinalStatus(
          AccountRequestStatus.PENDING_APPROVAL,
        ),
      ).toBe(false);
    });

    it('should return false for APPROVED', () => {
      expect(
        PortfolioRequestValidationService.isFinalStatus(
          AccountRequestStatus.APPROVED,
        ),
      ).toBe(false);
    });

    it('should return false for PROCESSING', () => {
      expect(
        PortfolioRequestValidationService.isFinalStatus(
          AccountRequestStatus.PROCESSING,
        ),
      ).toBe(false);
    });
  });

  describe('canBeCancelled', () => {
    it('should return true for DRAFT', () => {
      expect(
        PortfolioRequestValidationService.canBeCancelled(
          AccountRequestStatus.DRAFT,
        ),
      ).toBe(true);
    });

    it('should return true for PENDING_APPROVAL', () => {
      expect(
        PortfolioRequestValidationService.canBeCancelled(
          AccountRequestStatus.PENDING_APPROVAL,
        ),
      ).toBe(true);
    });

    it('should return true for PENDING_USER_CONFIRMATION', () => {
      expect(
        PortfolioRequestValidationService.canBeCancelled(
          AccountRequestStatus.PENDING_USER_CONFIRMATION,
        ),
      ).toBe(true);
    });

    it('should return false for APPROVED', () => {
      expect(
        PortfolioRequestValidationService.canBeCancelled(
          AccountRequestStatus.APPROVED,
        ),
      ).toBe(false);
    });

    it('should return false for PROCESSING', () => {
      expect(
        PortfolioRequestValidationService.canBeCancelled(
          AccountRequestStatus.PROCESSING,
        ),
      ).toBe(false);
    });

    it('should return false for COMPLETED', () => {
      expect(
        PortfolioRequestValidationService.canBeCancelled(
          AccountRequestStatus.COMPLETED,
        ),
      ).toBe(false);
    });
  });

  describe('isAwaitingUserConfirmation', () => {
    it('should return true for PENDING_USER_CONFIRMATION', () => {
      expect(
        PortfolioRequestValidationService.isAwaitingUserConfirmation(
          AccountRequestStatus.PENDING_USER_CONFIRMATION,
        ),
      ).toBe(true);
    });

    it('should return false for other statuses', () => {
      expect(
        PortfolioRequestValidationService.isAwaitingUserConfirmation(
          AccountRequestStatus.PENDING_APPROVAL,
        ),
      ).toBe(false);
      expect(
        PortfolioRequestValidationService.isAwaitingUserConfirmation(
          AccountRequestStatus.APPROVED,
        ),
      ).toBe(false);
    });
  });

  describe('isAwaitingApproval', () => {
    it('should return true for PENDING_APPROVAL', () => {
      expect(
        PortfolioRequestValidationService.isAwaitingApproval(
          AccountRequestStatus.PENDING_APPROVAL,
        ),
      ).toBe(true);
    });

    it('should return false for other statuses', () => {
      expect(
        PortfolioRequestValidationService.isAwaitingApproval(
          AccountRequestStatus.PENDING_USER_CONFIRMATION,
        ),
      ).toBe(false);
      expect(
        PortfolioRequestValidationService.isAwaitingApproval(
          AccountRequestStatus.APPROVED,
        ),
      ).toBe(false);
    });
  });

  describe('validatePortfolioChangeRequired', () => {
    it('should not throw when portfolios are different', () => {
      expect(() =>
        PortfolioRequestValidationService.validatePortfolioChangeRequired(
          'portfolio-old',
          'portfolio-new',
        ),
      ).not.toThrow();
    });

    it('should not throw when current portfolio is null', () => {
      expect(() =>
        PortfolioRequestValidationService.validatePortfolioChangeRequired(
          null,
          'portfolio-new',
        ),
      ).not.toThrow();
    });

    it('should throw when portfolios are the same', () => {
      expect(() =>
        PortfolioRequestValidationService.validatePortfolioChangeRequired(
          'portfolio-same',
          'portfolio-same',
        ),
      ).toThrow(NoPortfolioChangeRequiredError);
    });
  });

  describe('validatePortfolioRiskMatch', () => {
    it('should not throw when risk level matches AGGRESSIVE profile', () => {
      expect(() =>
        PortfolioRequestValidationService.validatePortfolioRiskMatch(
          RiskLevel.HIGH,
          RiskProfileType.AGGRESSIVE,
        ),
      ).not.toThrow();
    });

    it('should not throw when risk level matches BALANCED profile', () => {
      expect(() =>
        PortfolioRequestValidationService.validatePortfolioRiskMatch(
          RiskLevel.MEDIUM,
          RiskProfileType.BALANCED,
        ),
      ).not.toThrow();
    });

    it('should not throw when risk level matches CONSERVATIVE profile', () => {
      expect(() =>
        PortfolioRequestValidationService.validatePortfolioRiskMatch(
          RiskLevel.LOW,
          RiskProfileType.CONSERVATIVE,
        ),
      ).not.toThrow();
    });

    it('should throw when risk level does not match profile', () => {
      expect(() =>
        PortfolioRequestValidationService.validatePortfolioRiskMatch(
          RiskLevel.HIGH,
          RiskProfileType.CONSERVATIVE,
        ),
      ).toThrow(PortfolioMismatchError);
    });
  });

  describe('riskProfileToRiskLevel', () => {
    it('should convert AGGRESSIVE to HIGH', () => {
      expect(
        PortfolioRequestValidationService.riskProfileToRiskLevel(
          RiskProfileType.AGGRESSIVE,
        ),
      ).toBe(RiskLevel.HIGH);
    });

    it('should convert BALANCED to MEDIUM', () => {
      expect(
        PortfolioRequestValidationService.riskProfileToRiskLevel(
          RiskProfileType.BALANCED,
        ),
      ).toBe(RiskLevel.MEDIUM);
    });

    it('should convert CONSERVATIVE to LOW', () => {
      expect(
        PortfolioRequestValidationService.riskProfileToRiskLevel(
          RiskProfileType.CONSERVATIVE,
        ),
      ).toBe(RiskLevel.LOW);
    });
  });

  describe('riskLevelToRiskProfile', () => {
    it('should convert HIGH to AGGRESSIVE', () => {
      expect(
        PortfolioRequestValidationService.riskLevelToRiskProfile(
          RiskLevel.HIGH,
        ),
      ).toBe(RiskProfileType.AGGRESSIVE);
    });

    it('should convert MEDIUM to BALANCED', () => {
      expect(
        PortfolioRequestValidationService.riskLevelToRiskProfile(
          RiskLevel.MEDIUM,
        ),
      ).toBe(RiskProfileType.BALANCED);
    });

    it('should convert LOW to CONSERVATIVE', () => {
      expect(
        PortfolioRequestValidationService.riskLevelToRiskProfile(RiskLevel.LOW),
      ).toBe(RiskProfileType.CONSERVATIVE);
    });
  });

  describe('determineRequestType', () => {
    it('should return PORTFOLIO_ASSIGNMENT when currentPortfolioId is null', () => {
      expect(PortfolioRequestValidationService.determineRequestType(null)).toBe(
        AccountRequestType.PORTFOLIO_ASSIGNMENT,
      );
    });

    it('should return PORTFOLIO_CHANGE when currentPortfolioId is present', () => {
      expect(
        PortfolioRequestValidationService.determineRequestType('portfolio-123'),
      ).toBe(AccountRequestType.PORTFOLIO_CHANGE);
    });
  });

  describe('getRequestTypeDisplayName', () => {
    it('should return Portfolio Assignment for PORTFOLIO_ASSIGNMENT', () => {
      expect(
        PortfolioRequestValidationService.getRequestTypeDisplayName(
          AccountRequestType.PORTFOLIO_ASSIGNMENT,
        ),
      ).toBe('Portfolio Assignment');
    });

    it('should return Portfolio Change for PORTFOLIO_CHANGE', () => {
      expect(
        PortfolioRequestValidationService.getRequestTypeDisplayName(
          AccountRequestType.PORTFOLIO_CHANGE,
        ),
      ).toBe('Portfolio Change');
    });

    it('should return the type itself for unknown types', () => {
      expect(
        PortfolioRequestValidationService.getRequestTypeDisplayName(
          'unknown_type' as any,
        ),
      ).toBe('unknown_type');
    });
  });

  describe('getStatusDisplayName', () => {
    it('should return Draft for DRAFT', () => {
      expect(
        PortfolioRequestValidationService.getStatusDisplayName(
          AccountRequestStatus.DRAFT,
        ),
      ).toBe('Draft');
    });

    it('should return Pending User Confirmation for PENDING_USER_CONFIRMATION', () => {
      expect(
        PortfolioRequestValidationService.getStatusDisplayName(
          AccountRequestStatus.PENDING_USER_CONFIRMATION,
        ),
      ).toBe('Pending User Confirmation');
    });

    it('should return Pending Approval for PENDING_APPROVAL', () => {
      expect(
        PortfolioRequestValidationService.getStatusDisplayName(
          AccountRequestStatus.PENDING_APPROVAL,
        ),
      ).toBe('Pending Approval');
    });

    it('should return Approved for APPROVED', () => {
      expect(
        PortfolioRequestValidationService.getStatusDisplayName(
          AccountRequestStatus.APPROVED,
        ),
      ).toBe('Approved');
    });

    it('should return Rejected for REJECTED', () => {
      expect(
        PortfolioRequestValidationService.getStatusDisplayName(
          AccountRequestStatus.REJECTED,
        ),
      ).toBe('Rejected');
    });

    it('should return Processing for PROCESSING', () => {
      expect(
        PortfolioRequestValidationService.getStatusDisplayName(
          AccountRequestStatus.PROCESSING,
        ),
      ).toBe('Processing');
    });

    it('should return Completed for COMPLETED', () => {
      expect(
        PortfolioRequestValidationService.getStatusDisplayName(
          AccountRequestStatus.COMPLETED,
        ),
      ).toBe('Completed');
    });

    it('should return Cancelled for CANCELLED', () => {
      expect(
        PortfolioRequestValidationService.getStatusDisplayName(
          AccountRequestStatus.CANCELLED,
        ),
      ).toBe('Cancelled');
    });

    it('should return Failed for FAILED', () => {
      expect(
        PortfolioRequestValidationService.getStatusDisplayName(
          AccountRequestStatus.FAILED,
        ),
      ).toBe('Failed');
    });
  });

  describe('getValidNextStatuses', () => {
    it('should return valid next statuses for DRAFT', () => {
      const validStatuses =
        PortfolioRequestValidationService.getValidNextStatuses(
          AccountRequestStatus.DRAFT,
        );
      expect(validStatuses).toContain(AccountRequestStatus.PENDING_APPROVAL);
      expect(validStatuses).toContain(
        AccountRequestStatus.PENDING_USER_CONFIRMATION,
      );
      expect(validStatuses).toContain(AccountRequestStatus.CANCELLED);
    });

    it('should return empty array for terminal statuses', () => {
      expect(
        PortfolioRequestValidationService.getValidNextStatuses(
          AccountRequestStatus.COMPLETED,
        ),
      ).toEqual([]);
      expect(
        PortfolioRequestValidationService.getValidNextStatuses(
          AccountRequestStatus.REJECTED,
        ),
      ).toEqual([]);
      expect(
        PortfolioRequestValidationService.getValidNextStatuses(
          AccountRequestStatus.CANCELLED,
        ),
      ).toEqual([]);
    });
  });

  describe('isPortfolioAssignment', () => {
    it('should return true for PORTFOLIO_ASSIGNMENT', () => {
      expect(
        PortfolioRequestValidationService.isPortfolioAssignment(
          AccountRequestType.PORTFOLIO_ASSIGNMENT,
        ),
      ).toBe(true);
    });

    it('should return false for PORTFOLIO_CHANGE', () => {
      expect(
        PortfolioRequestValidationService.isPortfolioAssignment(
          AccountRequestType.PORTFOLIO_CHANGE,
        ),
      ).toBe(false);
    });
  });

  describe('isPortfolioChange', () => {
    it('should return true for PORTFOLIO_CHANGE', () => {
      expect(
        PortfolioRequestValidationService.isPortfolioChange(
          AccountRequestType.PORTFOLIO_CHANGE,
        ),
      ).toBe(true);
    });

    it('should return false for PORTFOLIO_ASSIGNMENT', () => {
      expect(
        PortfolioRequestValidationService.isPortfolioChange(
          AccountRequestType.PORTFOLIO_ASSIGNMENT,
        ),
      ).toBe(false);
    });
  });

  describe('isPortfolioRequest', () => {
    it('should return true for PORTFOLIO_ASSIGNMENT', () => {
      expect(
        PortfolioRequestValidationService.isPortfolioRequest(
          AccountRequestType.PORTFOLIO_ASSIGNMENT,
        ),
      ).toBe(true);
    });

    it('should return true for PORTFOLIO_CHANGE', () => {
      expect(
        PortfolioRequestValidationService.isPortfolioRequest(
          AccountRequestType.PORTFOLIO_CHANGE,
        ),
      ).toBe(true);
    });

    it('should return false for FUND_WITHDRAWAL', () => {
      expect(
        PortfolioRequestValidationService.isPortfolioRequest(
          AccountRequestType.FUND_WITHDRAWAL,
        ),
      ).toBe(false);
    });
  });
});
