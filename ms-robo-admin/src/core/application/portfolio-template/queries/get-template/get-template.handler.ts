import { Inject, Injectable } from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { GetTemplateQuery } from './get-template.query';
import { PORTFOLIO_TEMPLATE_REPOSITORY } from '@shared/constants/injection-tokens';
import {
  PortfolioTemplatePort,
  PortfolioTemplateWithDetails,
} from '../../ports';

@Injectable()
@QueryHandler(GetTemplateQuery)
export class GetTemplateHandler
  implements
    IQueryHandler<GetTemplateQuery, PortfolioTemplateWithDetails | null>
{
  constructor(
    @Inject(PORTFOLIO_TEMPLATE_REPOSITORY)
    private readonly templateRepository: PortfolioTemplatePort,
  ) {}

  async execute(
    query: GetTemplateQuery,
  ): Promise<PortfolioTemplateWithDetails | null> {
    return this.templateRepository.findTemplateById(query.id);
  }
}
