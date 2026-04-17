import { DomainException } from '@shared/exceptions';

export class TemplateNotFoundError extends DomainException {
  constructor(templateId: string) {
    super(`Portfolio template '${templateId}' not found`, 'TEMPLATE_NOT_FOUND');
  }
}
