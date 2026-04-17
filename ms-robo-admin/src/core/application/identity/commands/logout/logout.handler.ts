import { Inject, Injectable } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { LogoutCommand } from './logout.command';
import { SessionRepositoryPort } from '../../ports/session-repository.port';
import { SESSION_REPOSITORY } from '@shared/constants/injection-tokens';

@Injectable()
@CommandHandler(LogoutCommand)
export class LogoutHandler implements ICommandHandler<LogoutCommand, void> {
  constructor(
    @Inject(SESSION_REPOSITORY)
    private readonly sessionRepository: SessionRepositoryPort,
  ) {}

  async execute(command: LogoutCommand): Promise<void> {
    await this.sessionRepository.deleteById(command.sessionId);
  }
}
