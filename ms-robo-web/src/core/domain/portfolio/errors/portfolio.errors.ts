import { DomainException } from '@shared/exceptions';

export class PortfolioNotFoundError extends DomainException {
  constructor(portfolioId: string) {
    super(`Portfolio '${portfolioId}' not found`, 'PORTFOLIO_NOT_FOUND');
  }
}

export class PortfolioAccessDeniedError extends DomainException {
  constructor(portfolioId: string) {
    super(
      `Access denied to portfolio '${portfolioId}'`,
      'PORTFOLIO_ACCESS_DENIED',
    );
  }
}

export class NoExistingStrategyError extends DomainException {
  constructor() {
    super(
      'No existing portfolio strategy found. Please submit a questionnaire first.',
      'NO_EXISTING_STRATEGY',
    );
  }
}
