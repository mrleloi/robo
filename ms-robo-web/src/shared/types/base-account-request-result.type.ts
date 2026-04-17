import { AccountRequestStatus } from '@persistence/entities/enums';

export interface BaseAccountRequestResultData {
  id: string;
  accountId: string;
  requesterId: string;
  requesterName: string | undefined;
  requestDate: Date;
  status: AccountRequestStatus;
  statusDisplayName: string;
  amount: string | undefined;
  currency: string | undefined;
  approverId: string | undefined;
  approverName: string | undefined;
  approvedAt: Date | undefined;
  rejectionReason: string | undefined;
  processedAt: Date | undefined;
  expiresAt: Date | undefined;
  createdAt: Date;
  updatedAt: Date | undefined;
}

export class BaseAccountRequestResult {
  public readonly id: string;
  public readonly accountId: string;
  public readonly requesterId: string;
  public readonly requesterName: string | undefined;
  public readonly requestDate: Date;
  public readonly status: AccountRequestStatus;
  public readonly statusDisplayName: string;
  public readonly amount: string | undefined;
  public readonly currency: string | undefined;
  public readonly approverId: string | undefined;
  public readonly approverName: string | undefined;
  public readonly approvedAt: Date | undefined;
  public readonly rejectionReason: string | undefined;
  public readonly processedAt: Date | undefined;
  public readonly expiresAt: Date | undefined;
  public readonly createdAt: Date;
  public readonly updatedAt: Date | undefined;

  constructor(data: BaseAccountRequestResultData) {
    this.id = data.id;
    this.accountId = data.accountId;
    this.requesterId = data.requesterId;
    this.requesterName = data.requesterName;
    this.requestDate = data.requestDate;
    this.status = data.status;
    this.statusDisplayName = data.statusDisplayName;
    this.amount = data.amount;
    this.currency = data.currency;
    this.approverId = data.approverId;
    this.approverName = data.approverName;
    this.approvedAt = data.approvedAt;
    this.rejectionReason = data.rejectionReason;
    this.processedAt = data.processedAt;
    this.expiresAt = data.expiresAt;
    this.createdAt = data.createdAt;
    this.updatedAt = data.updatedAt;
  }
}
