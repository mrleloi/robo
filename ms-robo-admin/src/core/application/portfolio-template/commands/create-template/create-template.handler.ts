import { Inject, Injectable } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { CreateTemplateCommand } from './create-template.command';
import { PORTFOLIO_TEMPLATE_REPOSITORY } from '@shared/constants/injection-tokens';
import {
  PortfolioTemplatePort,
  PortfolioTemplateWithDetails,
} from '../../ports';
import { validateTemplateDetails } from '@core/domain/portfolio-template/services/template-detail-validation';

@Injectable()
@CommandHandler(CreateTemplateCommand)
export class CreateTemplateHandler
  implements
    ICommandHandler<CreateTemplateCommand, PortfolioTemplateWithDetails>
{
  constructor(
    @Inject(PORTFOLIO_TEMPLATE_REPOSITORY)
    private readonly templateRepository: PortfolioTemplatePort,
  ) {}

  async execute(
    command: CreateTemplateCommand,
  ): Promise<PortfolioTemplateWithDetails> {
    validateTemplateDetails(command.details);

    return this.templateRepository.createTemplate({
      name: command.name,
      description: command.description,
      companyId: command.companyId,
      riskLevel: command.riskLevel,
      details: command.details,
    });
  }
}
