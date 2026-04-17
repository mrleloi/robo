import { Inject, Injectable } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { CopyTemplateCommand } from './copy-template.command';
import { PORTFOLIO_TEMPLATE_REPOSITORY } from '@shared/constants/injection-tokens';
import {
  PortfolioTemplatePort,
  PortfolioTemplateWithDetails,
} from '../../ports';
import { TemplateNotFoundError } from '@core/domain/portfolio-template/errors';

@Injectable()
@CommandHandler(CopyTemplateCommand)
export class CopyTemplateHandler
  implements ICommandHandler<CopyTemplateCommand, PortfolioTemplateWithDetails>
{
  constructor(
    @Inject(PORTFOLIO_TEMPLATE_REPOSITORY)
    private readonly templateRepository: PortfolioTemplatePort,
  ) {}

  async execute(
    command: CopyTemplateCommand,
  ): Promise<PortfolioTemplateWithDetails> {
    // Check source template exists
    const exists = await this.templateRepository.templateExists(
      command.sourceId,
    );
    if (!exists) {
      throw new TemplateNotFoundError(command.sourceId);
    }

    return this.templateRepository.copyTemplate(
      command.sourceId,
      command.name,
      command.description,
    );
  }
}
