import { FundDepositDetails } from '@persistence/entities/account/account-request.entity';
import {
  BaseAccountRequestResult,
  BaseAccountRequestResultData,
} from '@shared/types';

export interface GetFundingRequestResultData
  extends BaseAccountRequestResultData {
  accountName: string | undefined;
  details: FundDepositDetails | undefined;
}

export class GetFundingRequestResult extends BaseAccountRequestResult {
  public readonly accountName: string | undefined;
  public readonly details: FundDepositDetails | undefined;

  constructor(data: GetFundingRequestResultData) {
    super(data);
    this.accountName = data.accountName;
    this.details = data.details;
  }
}
