/**
 * Raw account record from SUS8 datalake view `vw_robo_acct`.
 * Each row represents a distinct trading account with associated customer data.
 */
export interface Sus8Account {
  dealerCode: string | null;
  accountNo: string;
  parentAccountGroup: string | null;
  accountGroup: string | null;
  description: string | null;
  accountFullName: string | null;
  subAccountName: string | null;
  accountStatus: string | null;
  accountCategory: string | null;
  authorizedName: string | null;
  officeLocation: string | null;
  officerName: string | null;
  remark: string | null;

  // Primary customer
  customerKey: string | null;
  customerFullName: string | null;
  idIssueCode: string | null;
  idNumber: string | null;

  // Joint holder 1
  jointKey1: string | null;
  jointFullName1: string | null;
  jointIdIssueCode1: string | null;
  jointIdNumber1: string | null;

  // Joint holder 2
  jointKey2: string | null;
  jointFullName2: string | null;
  jointIdIssueCode2: string | null;
  jointIdNumber2: string | null;

  // Contact information
  phoneCountry: string | null;
  phone: string | null;
  phone1Country: string | null;
  phone1: string | null;
  email: string | null;

  // Dates
  accountOpenDate: Date | null;
  accountClosedDate: Date | null;
  dateOfBirth: Date | null;

  // Correspondence address
  corrAddr1: string | null;
  corrAddr2: string | null;
  corrAddr3: string | null;
  corrAddr4: string | null;
  corrAddr5: string | null;
  corrState: string | null;
  corrPostcode: string | null;
  corrCountry: string | null;

  // Print statement
  printStatement: string | null;
}

export abstract class Sus8DataPort {
  abstract fetchNewUsersSince(since: Date): Promise<Sus8Account[]>;
  abstract fetchAccountChunk(
    limit: number,
    offset: number,
  ): Promise<Sus8Account[]>;
}
