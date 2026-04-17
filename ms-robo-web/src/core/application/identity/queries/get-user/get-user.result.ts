import {
  UserWithRelations,
  UserAgentInfo,
  UserClientInfo,
  UserAccountInfo,
} from '../../ports/user-repository.port';

export type GetUserResult = UserWithRelations;

export { UserAgentInfo, UserClientInfo, UserAccountInfo };
