export interface ContactSeedData {
  name: string;
  email?: string;
  tel1Country?: string;
  tel1?: string;
  addr1?: string;
  addr2?: string;
  postcode?: string;
  state?: string;
  country?: string;
}

export interface AccountGroupSeedData {
  name: string;
  category?: string;
  tradeSource?: string;
}

export interface CompanySeedData {
  name: string;
  registerNo?: string;
  website?: string;
  contact?: ContactSeedData;
}

export interface BranchSeedData {
  companyName: string;
  name: string;
  oldName?: string;
  contact?: ContactSeedData;
}

/**
 * Default organization hierarchy for UOB Portal
 *
 * Company -> Branch -> Agent
 */

export const companySeedData: CompanySeedData[] = [
  {
    name: 'UOB Kay Hian',
    registerNo: '197000447W',
    website: 'https://www.uobkayhian.com',
    contact: {
      name: 'UOB Kay Hian Headquarters',
      email: 'info@uobkayhian.com',
      tel1Country: '+65',
      tel1: '65357600',
      addr1: '8 Anthony Road',
      addr2: '#01-01',
      postcode: '229957',
      state: 'Singapore',
      country: 'SG',
    },
  },
];

export const branchSeedData: BranchSeedData[] = [
  {
    companyName: 'UOB Kay Hian',
    name: 'UOB Kay Hian - Head Office',
    contact: {
      name: 'Head Office Contact',
      email: 'headoffice@uobkayhian.com',
      tel1Country: '+65',
      tel1: '65357600',
      addr1: '8 Anthony Road',
      addr2: '#01-01',
      postcode: '229957',
      state: 'Singapore',
      country: 'SG',
    },
  },
];

/**
 * Account Groups - Used to categorize accounts by type
 * Categories: Cash, Margin, Managed
 */
export const accountGroupSeedData: AccountGroupSeedData[] = [
  {
    name: 'Cash Account',
    category: 'Cash',
    tradeSource: 'INTERNAL',
  },
  {
    name: 'Margin Account',
    category: 'Margin',
    tradeSource: 'INTERNAL',
  },
  {
    name: 'Managed Account',
    category: 'Managed',
    tradeSource: 'INTERNAL',
  },
];
