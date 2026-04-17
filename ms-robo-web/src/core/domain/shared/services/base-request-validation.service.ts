import { AccountRequestStatus } from '@persistence/entities/enums';
import {
  StatusTransitionsMap,
  StatusTransitionErrorFactory,
  isFinalStatus as baseisFinalStatus,
  getStatusDisplayName as baseGetStatusDisplayName,
  canTransitionTo as baseCanTransitionTo,
  validateStatusTransition as baseValidateStatusTransition,
  getValidNextStatuses as baseGetValidNextStatuses,
} from './base-status-validation.service';

export interface RequestValidationConfig {
  transitions: StatusTransitionsMap;
  cancellableStatuses: AccountRequestStatus[];
  errorFactory: StatusTransitionErrorFactory;
}

export function createRequestValidationMethods(
  config: RequestValidationConfig,
) {
  return {
    validateStatusTransition(
      currentStatus: AccountRequestStatus,
      targetStatus: AccountRequestStatus,
    ): void {
      baseValidateStatusTransition(
        config.transitions,
        currentStatus,
        targetStatus,
        config.errorFactory,
      );
    },

    canTransitionTo(
      currentStatus: AccountRequestStatus,
      targetStatus: AccountRequestStatus,
    ): boolean {
      return baseCanTransitionTo(
        config.transitions,
        currentStatus,
        targetStatus,
      );
    },

    isFinalStatus(status: AccountRequestStatus): boolean {
      return baseisFinalStatus(status);
    },

    canBeCancelled(status: AccountRequestStatus): boolean {
      return config.cancellableStatuses.includes(status);
    },

    getStatusDisplayName(status: AccountRequestStatus): string {
      return baseGetStatusDisplayName(status);
    },

    getValidNextStatuses(
      currentStatus: AccountRequestStatus,
    ): AccountRequestStatus[] {
      return baseGetValidNextStatuses(config.transitions, currentStatus);
    },
  };
}
