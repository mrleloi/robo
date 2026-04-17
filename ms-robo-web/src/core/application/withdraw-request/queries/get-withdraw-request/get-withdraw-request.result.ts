import { AccountRequestType } from '@persistence/entities/enums';
import {
  BaseAccountRequestResult,
  BaseAccountRequestResultData,
} from '@shared/types';

export interface GetWithdrawRequestResultData
  extends BaseAccountRequestResultData {
  requestType: AccountRequestType;
  details: Record<string, any> | undefined;
}

export class GetWithdrawRequestResult extends BaseAccountRequestResult {
  public readonly requestType: AccountRequestType;
  public readonly details: Record<string, any> | undefined;

  constructor(data: GetWithdrawRequestResultData) {
    super(data);
    this.requestType = data.requestType;
    this.details = data.details;
  }
}
