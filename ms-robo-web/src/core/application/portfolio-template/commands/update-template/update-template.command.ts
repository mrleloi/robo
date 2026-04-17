import { RiskLevel } from '@persistence/entities/enums';
import type { TemplateDetailInput } from '../../ports';

export class UpdateTemplateCommand {
  constructor(
    public readonly id: string,
    public readonly name?: string,
    public readonly description?: string,
    public readonly riskLevel?: RiskLevel,
    public readonly details?: TemplateDetailInput[],
  ) {}
}
