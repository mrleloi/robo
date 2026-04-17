import { StatusChangeResult } from '@core/application/shared/results';

/**
 * Result for reject withdraw request command
 *
 * Re-exports StatusChangeResult for backward compatibility and
 * domain-specific naming while eliminating duplication.
 */
export class RejectWithdrawRequestResult extends StatusChangeResult {}
