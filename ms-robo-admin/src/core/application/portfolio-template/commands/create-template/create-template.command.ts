import { RiskLevel } from '@persistence/entities/enums';
import type { TemplateDetailInput } from '../../ports';

export class CreateTemplateCommand {
  constructor(
    public readonly name: string,
    public readonly companyId: string,
    public readonly riskLevel: RiskLevel,
    public readonly details: TemplateDetailInput[],
    public readonly description?: string,
  ) {}
}
