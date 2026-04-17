import { SystemParameterEntity } from '@persistence/entities';

/**
 * Abstract repository for SystemParameter (system configuration).
 */
export abstract class SystemParameterRepository {
  abstract findById(id: string): Promise<SystemParameterEntity | null>;
  abstract findByTypeAndCode(
    type: string,
    code: string,
    companyId?: string,
    branchId?: string,
  ): Promise<SystemParameterEntity | null>;
  abstract findByType(type: string): Promise<SystemParameterEntity[]>;
  abstract getValue(
    type: string,
    code: string,
    companyId?: string,
    branchId?: string,
  ): Promise<string | null>;
  abstract findAll(): Promise<SystemParameterEntity[]>;
  abstract create(
    data: Partial<SystemParameterEntity>,
  ): Promise<SystemParameterEntity>;
  abstract update(
    id: string,
    data: Partial<SystemParameterEntity>,
  ): Promise<SystemParameterEntity>;
  abstract delete(id: string): Promise<void>;
}
