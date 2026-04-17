import { Column } from 'typeorm';
import { AuditableEntity } from './auditable.entity';

/**
 * Abstract base class providing common address columns for import staging entities.
 *
 * Shared by: ImpClientEntity, ImpAccountEntity.
 * Not a concrete @Entity() - TypeORM inherits @Column() decorators from parent classes.
 */
export abstract class BaseImportAddressColumns extends AuditableEntity {
  @Column({ type: 'varchar', length: 40, nullable: true })
  addr1: string | null;

  @Column({ type: 'varchar', length: 40, nullable: true })
  addr2: string | null;

  @Column({ type: 'varchar', length: 40, nullable: true })
  addr3: string | null;

  @Column({ type: 'varchar', length: 40, nullable: true })
  addr4: string | null;

  @Column({ type: 'varchar', length: 40, nullable: true })
  addr5: string | null;

  @Column({ type: 'varchar', length: 40, nullable: true })
  state: string | null;

  @Column({ type: 'varchar', length: 10, nullable: true })
  postcode: string | null;

  @Column({ type: 'varchar', length: 30, nullable: true })
  country: string | null;
}
