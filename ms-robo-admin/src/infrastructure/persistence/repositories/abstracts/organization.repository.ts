import {
  CompanyEntity,
  BranchEntity,
  AgentEntity,
} from '@persistence/entities';

/**
 * Abstract repository for Company entities.
 */
export abstract class CompanyRepository {
  abstract findById(id: string): Promise<CompanyEntity | null>;
  abstract findByName(name: string): Promise<CompanyEntity | null>;
  abstract findAll(): Promise<CompanyEntity[]>;
  abstract create(data: Partial<CompanyEntity>): Promise<CompanyEntity>;
  abstract update(
    id: string,
    data: Partial<CompanyEntity>,
  ): Promise<CompanyEntity>;
  abstract softDelete(id: string): Promise<void>;
}

/**
 * Abstract repository for Branch entities.
 */
export abstract class BranchRepository {
  abstract findById(id: string): Promise<BranchEntity | null>;
  abstract findByName(name: string): Promise<BranchEntity | null>;
  abstract findByCompany(companyId: string): Promise<BranchEntity[]>;
  abstract findAll(): Promise<BranchEntity[]>;
  abstract create(data: Partial<BranchEntity>): Promise<BranchEntity>;
  abstract update(
    id: string,
    data: Partial<BranchEntity>,
  ): Promise<BranchEntity>;
  abstract softDelete(id: string): Promise<void>;
}

/**
 * Abstract repository for Agent entities.
 */
export abstract class AgentRepository {
  abstract findById(id: string): Promise<AgentEntity | null>;
  abstract findByName(name: string): Promise<AgentEntity | null>;
  abstract findByBranch(branchId: string): Promise<AgentEntity[]>;
  abstract findByUser(userId: string): Promise<AgentEntity | null>;
  abstract findAll(): Promise<AgentEntity[]>;
  abstract create(data: Partial<AgentEntity>): Promise<AgentEntity>;
  abstract update(id: string, data: Partial<AgentEntity>): Promise<AgentEntity>;
  abstract softDelete(id: string): Promise<void>;
}
