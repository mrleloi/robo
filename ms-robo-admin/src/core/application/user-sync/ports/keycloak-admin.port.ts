export interface KeycloakCreateUserPayload {
  username: string;
  email: string;
  firstName?: string;
  lastName?: string;
  enabled: boolean;
  credentials: Array<{
    type: 'password';
    value: string;
    temporary: boolean;
  }>;
}

export abstract class KeycloakAdminPort {
  abstract getServiceToken(): Promise<string>;
  abstract createUser(payload: KeycloakCreateUserPayload): Promise<string>;
  abstract findUserByEmail(email: string): Promise<string | null>;
}
