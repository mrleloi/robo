import { Inject, Injectable } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { DeleteTemplateCommand } from './delete-template.command';
import { PORTFOLIO_TEMPLATE_REPOSITORY } from '@shared/constants/injection-tokens';
import { PortfolioTemplatePort } from '../../ports';
import { TemplateNotFoundError } from '@core/domain/portfolio-template/errors';

@Injectable()
@CommandHandler(DeleteTemplateCommand)
export class DeleteTemplateHandler
  implements ICommandHandler<DeleteTemplateCommand, void>
{
  constructor(
    @Inject(PORTFOLIO_TEMPLATE_REPOSITORY)
    private readonly templateRepository: PortfolioTemplatePort,
  ) {}

  async execute(command: DeleteTemplateCommand): Promise<void> {
    // Check template exists
    const exists = await this.templateRepository.templateExists(command.id);
    if (!exists) {
      throw new TemplateNotFoundError(command.id);
    }

    await this.templateRepository.softDeleteTemplate(command.id);
  }
}
