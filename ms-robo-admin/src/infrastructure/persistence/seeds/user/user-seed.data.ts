import { existsSync, readFileSync } from 'fs';
import { join } from 'path';
import { TradeSource } from '@persistence/entities';

/**
 * Agent info for agent userType roles
 */
export interface AgentSeedInfo {
  name?: string;
  shortName?: string;
  nric?: string;
  tradeGroup?: string;
  tradeSource?: TradeSource;
}

/**
 * Client info for client userType roles
 */
export interface ClientSeedInfo {
  name?: string;
  shortName?: string;
  nric?: string;
  gender?: string;
  dateOfBirth?: string;
}

/**
 * User seed data structure
 */
export interface UserSeedData {
  username: string;
  password: string;
  firstName: string;
  lastName: string;
  roleName: string;
  /** Required for agent userType roles */
  branchName?: string;
  /** Optional agent details for agent userType */
  agentInfo?: AgentSeedInfo;
  /** Optional client details for client userType */
  clientInfo?: ClientSeedInfo;
}

/**
 * Raw JSON config structure (tradeSource as string)
 */
interface RawAgentSeedInfo {
  name?: string;
  shortName?: string;
  nric?: string;
  tradeGroup?: string;
  tradeSource?: string;
}

interface RawUserSeedData {
  username: string;
  password: string;
  firstName: string;
  lastName: string;
  roleName: string;
  branchName?: string;
  agentInfo?: RawAgentSeedInfo;
  clientInfo?: ClientSeedInfo;
}

/**
 * Map string to TradeSource enum
 */
function mapTradeSource(value?: string): TradeSource | undefined {
  if (!value) return undefined;
  const mapping: Record<string, TradeSource> = {
    BLOOMBERG: TradeSource.BLOOMBERG,
    REUTERS: TradeSource.REUTERS,
    INTERNAL: TradeSource.INTERNAL,
    MANUAL: TradeSource.MANUAL,
  };
  return mapping[value.toUpperCase()];
}

/**
 * Transform raw JSON data to typed UserSeedData
 */
function transformConfig(raw: RawUserSeedData[]): UserSeedData[] {
  return raw.map((item) => ({
    ...item,
    agentInfo: item.agentInfo
      ? {
          ...item.agentInfo,
          tradeSource: mapTradeSource(item.agentInfo.tradeSource),
        }
      : undefined,
  }));
}

/**
 * Load user seed data from configuration file
 * Falls back to example config if main config doesn't exist
 */
function loadUserSeedData(): UserSeedData[] {
  const configPath = join(__dirname, 'user-seed.config.json');
  const examplePath = join(__dirname, 'user-seed.config.example.json');

  let filePath: string;
  if (existsSync(configPath)) {
    filePath = configPath;
  } else if (existsSync(examplePath)) {
    console.warn(
      'user-seed.config.json not found, using example config. Copy user-seed.config.example.json to user-seed.config.json to customize.',
    );
    filePath = examplePath;
  } else {
    console.error('No user seed configuration found');
    return [];
  }

  const rawData: RawUserSeedData[] = JSON.parse(
    readFileSync(filePath, 'utf-8'),
  );
  return transformConfig(rawData);
}

/**
 * User seed data
 * roleName corresponds to the role.name in the authorization-seed.data.ts
 *
 * Role userTypes:
 * - 'admin': system-administrator, back-office-user -> No associated entities
 * - 'agent': trading-representative, staff -> Creates Agent + Account
 * - 'client': user -> Creates Client + Account + ClientAccount
 */
export const userSeedData: UserSeedData[] = loadUserSeedData();
