import { TrCodeEntity } from '@persistence/entities';

/**
 * Abstract repository for TrCode entities.
 * TR Code represents a Trading Representative code
 * that links an Agent to managed Accounts.
 */
export abstract class TrCodeRepository {
  abstract findById(id: string): Promise<TrCodeEntity | null>;
  abstract findByAgentId(agentId: string): Promise<TrCodeEntity[]>;
  abstract findByCode(code: string): Promise<TrCodeEntity | null>;
  abstract create(data: Partial<TrCodeEntity>): Promise<TrCodeEntity>;
  abstract update(
    id: string,
    data: Partial<TrCodeEntity>,
  ): Promise<TrCodeEntity>;
  abstract delete(id: string): Promise<void>;
}
