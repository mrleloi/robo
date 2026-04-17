import {
  AccountRequestStatus,
  AccountRequestType,
} from '@persistence/entities/enums';
import { RiskLevel } from '@persistence/entities/enums/holdings.enum';
import {
  PortfolioRequestInvalidStatusTransitionError,
  NoPortfolioChangeRequiredError,
  PortfolioMismatchError,
} from '../errors';
import { RiskProfileType } from '@core/domain/questionnaire/value-objects/risk-profile.vo';
import {
  BaseRequestValidationService,
  createValidationFacade,
} from '@core/domain/shared/services/base-request-validation.service';

const VALID_TRANSITIONS: Record<AccountRequestStatus, AccountRequestStatus[]> =
  {
    [AccountRequestStatus.DRAFT]: [
      AccountRequestStatus.PENDING_APPROVAL,
      AccountRequestStatus.PENDING_USER_CONFIRMATION,
      AccountRequestStatus.CANCELLED,
    ],
    [AccountRequestStatus.PENDING_USER_CONFIRMATION]: [
      AccountRequestStatus.APPROVED,
      AccountRequestStatus.CANCELLED,
    ],
    [AccountRequestStatus.PENDING_APPROVAL]: [
      AccountRequestStatus.APPROVED,
      AccountRequestStatus.REJECTED,
      AccountRequestStatus.CANCELLED,
    ],
    [AccountRequestStatus.APPROVED]: [],
    [AccountRequestStatus.PROCESSING]: [
      AccountRequestStatus.COMPLETED,
      AccountRequestStatus.FAILED,
    ],
    [AccountRequestStatus.REJECTED]: [],
    [AccountRequestStatus.COMPLETED]: [],
    [AccountRequestStatus.CANCELLED]: [],
    [AccountRequestStatus.FAILED]: [],
  };

const CANCELLABLE_STATUSES: AccountRequestStatus[] = [
  AccountRequestStatus.DRAFT,
  AccountRequestStatus.PENDING_APPROVAL,
  AccountRequestStatus.PENDING_USER_CONFIRMATION,
];

const RISK_PROFILE_TO_LEVEL: Record<RiskProfileType, RiskLevel> = {
  [RiskProfileType.AGGRESSIVE]: RiskLevel.HIGH,
  [RiskProfileType.BALANCED]: RiskLevel.MEDIUM,
  [RiskProfileType.CONSERVATIVE]: RiskLevel.LOW,
};

const RISK_LEVEL_TO_PROFILE: Record<RiskLevel, RiskProfileType> = {
  [RiskLevel.HIGH]: RiskProfileType.AGGRESSIVE,
  [RiskLevel.MEDIUM]: RiskProfileType.BALANCED,
  [RiskLevel.LOW]: RiskProfileType.CONSERVATIVE,
};

const REQUEST_TYPE_DISPLAY_NAMES: Record<string, string> = {
  [AccountRequestType.PORTFOLIO_ASSIGNMENT]: 'Portfolio Assignment',
  [AccountRequestType.PORTFOLIO_CHANGE]: 'Portfolio Change',
};

class PortfolioRequestValidationServiceInstance extends BaseRequestValidationService {
  protected readonly validTransitions = VALID_TRANSITIONS;
  protected readonly cancellableStatuses = CANCELLABLE_STATUSES;

  protected createInvalidTransitionError(
    currentStatus: AccountRequestStatus,
    targetStatus: AccountRequestStatus,
  ) {
    return new PortfolioRequestInvalidStatusTransitionError(
      currentStatus,
      targetStatus,
    );
  }
}

const facade = createValidationFacade(
  new PortfolioRequestValidationServiceInstance(),
);

export class PortfolioRequestValidationService {
  static readonly validateStatusTransition = facade.validateStatusTransition;
  static readonly canTransitionTo = facade.canTransitionTo;
  static readonly isFinalStatus = facade.isFinalStatus;
  static readonly canBeCancelled = facade.canBeCancelled;
  static readonly getStatusDisplayName = facade.getStatusDisplayName;
  static readonly getValidNextStatuses = facade.getValidNextStatuses;

  static isAwaitingUserConfirmation(status: AccountRequestStatus): boolean {
    return status === AccountRequestStatus.PENDING_USER_CONFIRMATION;
  }

  static isAwaitingApproval(status: AccountRequestStatus): boolean {
    return status === AccountRequestStatus.PENDING_APPROVAL;
  }

  static validatePortfolioChangeRequired(
    currentPortfolioId: string | null,
    suggestedPortfolioId: string,
  ): void {
    if (currentPortfolioId === suggestedPortfolioId) {
      throw new NoPortfolioChangeRequiredError();
    }
  }

  static validatePortfolioRiskMatch(
    portfolioRiskLevel: RiskLevel,
    suggestedRiskProfileType: RiskProfileType,
  ): void {
    const expectedRiskLevel = RISK_PROFILE_TO_LEVEL[suggestedRiskProfileType];

    if (portfolioRiskLevel !== expectedRiskLevel) {
      throw new PortfolioMismatchError(
        suggestedRiskProfileType,
        portfolioRiskLevel,
      );
    }
  }

  static riskProfileToRiskLevel(profileType: RiskProfileType): RiskLevel {
    return RISK_PROFILE_TO_LEVEL[profileType];
  }

  static riskLevelToRiskProfile(riskLevel: RiskLevel): RiskProfileType {
    return RISK_LEVEL_TO_PROFILE[riskLevel];
  }

  static determineRequestType(
    currentPortfolioId: string | null,
  ): AccountRequestType {
    return currentPortfolioId === null
      ? AccountRequestType.PORTFOLIO_ASSIGNMENT
      : AccountRequestType.PORTFOLIO_CHANGE;
  }

  static getRequestTypeDisplayName(type: AccountRequestType | string): string {
    return REQUEST_TYPE_DISPLAY_NAMES[type] ?? type;
  }

  static isPortfolioAssignment(type: AccountRequestType | string): boolean {
    return type === AccountRequestType.PORTFOLIO_ASSIGNMENT;
  }

  static isPortfolioChange(type: AccountRequestType | string): boolean {
    return type === AccountRequestType.PORTFOLIO_CHANGE;
  }

  static isPortfolioRequest(type: AccountRequestType | string): boolean {
    return (
      type === AccountRequestType.PORTFOLIO_ASSIGNMENT ||
      type === AccountRequestType.PORTFOLIO_CHANGE
    );
  }
}
