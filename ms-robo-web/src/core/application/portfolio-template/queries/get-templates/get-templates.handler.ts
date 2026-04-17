import { Inject, Injectable } from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { GetTemplatesQuery } from './get-templates.query';
import { GetTemplatesResult } from './get-templates.result';
import { PORTFOLIO_TEMPLATE_REPOSITORY } from '@shared/constants/injection-tokens';
import { PortfolioTemplatePort } from '../../ports';

@Injectable()
@QueryHandler(GetTemplatesQuery)
export class GetTemplatesHandler
  implements IQueryHandler<GetTemplatesQuery, GetTemplatesResult>
{
  constructor(
    @Inject(PORTFOLIO_TEMPLATE_REPOSITORY)
    private readonly templateRepository: PortfolioTemplatePort,
  ) {}

  async execute(query: GetTemplatesQuery): Promise<GetTemplatesResult> {
    const { page, limit, filterOptions, sortOptions } = query;

    const result = await this.templateRepository.findTemplates({
      page,
      limit,
      companyId: filterOptions?.companyId,
      riskLevel: filterOptions?.riskLevel,
      search: filterOptions?.search,
      orderBy: sortOptions?.orderBy,
      order: sortOptions?.order,
    });

    return result;
  }
}
