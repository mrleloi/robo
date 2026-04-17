import { Inject, Injectable } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { UpdateTemplateCommand } from './update-template.command';
import { PORTFOLIO_TEMPLATE_REPOSITORY } from '@shared/constants/injection-tokens';
import {
  PortfolioTemplatePort,
  PortfolioTemplateWithDetails,
} from '../../ports';
import { TemplateNotFoundError } from '@core/domain/portfolio-template/errors';
import { validateTemplateDetails } from '@core/domain/portfolio-template/services/template-detail-validation';

@Injectable()
@CommandHandler(UpdateTemplateCommand)
export class UpdateTemplateHandler
  implements
    ICommandHandler<UpdateTemplateCommand, PortfolioTemplateWithDetails>
{
  constructor(
    @Inject(PORTFOLIO_TEMPLATE_REPOSITORY)
    private readonly templateRepository: PortfolioTemplatePort,
  ) {}

  async execute(
    command: UpdateTemplateCommand,
  ): Promise<PortfolioTemplateWithDetails> {
    const exists = await this.templateRepository.templateExists(command.id);
    if (!exists) {
      throw new TemplateNotFoundError(command.id);
    }

    if (command.details !== undefined) {
      validateTemplateDetails(command.details);
    }

    return this.templateRepository.updateTemplate(command.id, {
      name: command.name,
      description: command.description,
      riskLevel: command.riskLevel,
      details: command.details,
    });
  }
}
