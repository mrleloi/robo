/**
 * Result item for a TR Code with account count.
 */
export interface TrCodeWithAccountCount {
  id: string;
  code: string;
  name: string | null;
  status: string;
  accountCount: number;
}
