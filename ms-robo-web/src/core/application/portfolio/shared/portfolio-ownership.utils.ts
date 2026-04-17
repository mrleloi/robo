import { PortfolioPort } from '@core/application/portfolio-request/ports';
import {
  PortfolioNotFoundError,
  PortfolioAccessDeniedError,
} from '@core/domain/portfolio/errors';

export async function validatePortfolioOwnership(
  portfolioRepository: PortfolioPort,
  portfolioId: string,
  userId?: string,
): Promise<void> {
  if (!userId) return;

  const isOwner = await portfolioRepository.isOwner(portfolioId, userId);

  if (!isOwner) {
    const exists = await portfolioRepository.findById(portfolioId);
    if (!exists) {
      throw new PortfolioNotFoundError(portfolioId);
    }
    throw new PortfolioAccessDeniedError(portfolioId);
  }
}
