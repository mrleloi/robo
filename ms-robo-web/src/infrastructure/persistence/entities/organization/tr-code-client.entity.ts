import {
  Entity,
  PrimaryColumn,
  Column,
  ManyToOne,
  JoinColumn,
  Index,
  Unique,
  Relation,
} from 'typeorm';
import { AuditableEntity } from '../base/auditable.entity';
import type { TrCodeEntity } from './tr-code.entity';
import type { ClientEntity } from '../account/client.entity';

/**
 * TrCodeClient - Direct join entity linking TR Codes to Clients.
 * Supports assigning clients to a TR even when the client has no accounts yet.
 *
 * Data model: TrCode 1──→ N TrCodeClient N←──1 Client
 */
@Entity('tr_code_clients')
@Unique('uq_tr_code_client', ['trCodeId', 'clientId'])
export class TrCodeClientEntity extends AuditableEntity {
  @PrimaryColumn({ type: 'varchar', length: 20 })
  id: string;

  @Index('idx_tr_code_client_tr_code')
  @Column({ name: 'tr_code_id', type: 'varchar', length: 20 })
  trCodeId: string;

  @Index('idx_tr_code_client_client')
  @Column({ name: 'client_id', type: 'varchar', length: 20 })
  clientId: string;

  // Relationships
  @ManyToOne('TrCodeEntity', 'trCodeClients')
  @JoinColumn({ name: 'tr_code_id' })
  trCode?: Relation<TrCodeEntity>;

  @ManyToOne('ClientEntity', 'trCodeClients')
  @JoinColumn({ name: 'client_id' })
  client?: Relation<ClientEntity>;
}
