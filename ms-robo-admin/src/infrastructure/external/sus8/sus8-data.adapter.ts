import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Pool } from 'pg';
import type { AllConfigType } from '@infrastructure/config';
import { Sus8DataPort, Sus8Account } from '@core/application/user-sync/ports';

@Injectable()
export class Sus8DataAdapter extends Sus8DataPort implements OnModuleDestroy {
  private readonly pool: Pool;
  private readonly schema: string;
  private readonly logger = new Logger(Sus8DataAdapter.name);

  constructor(configService: ConfigService<AllConfigType>) {
    super();
    const config = configService.getOrThrow('sus8', { infer: true });
    this.schema = config.redshift.schema;

    if (!/^[a-z_][a-z0-9_]*$/.test(this.schema)) {
      throw new Error(`Invalid Redshift schema name: ${this.schema}`);
    }

    this.pool = new Pool({
      host: config.redshift.host,
      port: config.redshift.port,
      database: config.redshift.database,
      user: config.redshift.user,
      password: config.redshift.password,
      ssl: config.redshift.ssl ? { rejectUnauthorized: false } : false,
      max: 2,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 10000,
      statement_timeout: 60000,
    });
  }

  async fetchNewUsersSince(since: Date): Promise<Sus8Account[]> {
    this.logger.log(
      `Fetching accounts from Redshift opened since ${since.toISOString()}`,
    );

    const result = await this.pool.query(
      `SELECT * FROM ${this.schema}.vw_robo_acct WHERE DTACCTOPEN > $1 ORDER BY DTACCTOPEN ASC`,
      [since],
    );

    this.logger.log(
      `Fetched ${result.rows.length} accounts from Redshift (since ${since.toISOString()})`,
    );
    return result.rows.map((row) => this.mapToSus8Account(row));
  }

  async fetchAccountChunk(
    limit: number,
    offset: number,
  ): Promise<Sus8Account[]> {
    this.logger.log(
      `Fetching accounts chunk from Redshift (limit=${limit}, offset=${offset})`,
    );

    const result = await this.pool.query(
      `SELECT * FROM ${this.schema}.vw_robo_acct ORDER BY ACCTNO ASC LIMIT $1 OFFSET $2`,
      [limit, offset],
    );

    this.logger.log(
      `Fetched ${result.rows.length} accounts in chunk (offset=${offset})`,
    );
    return result.rows.map((row) => this.mapToSus8Account(row));
  }

  private mapToSus8Account(row: Record<string, unknown>): Sus8Account {
    return {
      dealerCode: (row.dealercd as string) ?? null,
      accountNo: row.acctno as string,
      parentAccountGroup: (row.paracgrpcd as string) ?? null,
      accountGroup: (row.acctgrpcd as string) ?? null,
      description: (row.descriptn as string) ?? null,
      accountFullName: (row.acctfname as string) ?? null,
      subAccountName: (row.subacctnm as string) ?? null,
      accountStatus: (row.acctstat as string) ?? null,
      accountCategory: (row.acctctgcd as string) ?? null,
      authorizedName: (row.autname1 as string) ?? null,
      officeLocation: (row.olocation as string) ?? null,
      officerName: (row.oofficernm as string) ?? null,
      remark: (row.remark1 as string) ?? null,

      // Primary customer
      customerKey: (row.custkey as string) ?? null,
      customerFullName: (row.custfname as string) ?? null,
      idIssueCode: (row.idissccd as string) ?? null,
      idNumber: (row.idnumber as string) ?? null,

      // Joint holder 1
      jointKey1: (row.custkeyj1 as string) ?? null,
      jointFullName1: (row.custfnam01 as string) ?? null,
      jointIdIssueCode1: (row.idissccd01 as string) ?? null,
      jointIdNumber1: (row.idnumber01 as string) ?? null,

      // Joint holder 2
      jointKey2: (row.custkeyj2 as string) ?? null,
      jointFullName2: (row.custfnam02 as string) ?? null,
      jointIdIssueCode2: (row.idissccd02 as string) || null,
      jointIdNumber2: (row.idnumber02 as string) ?? null,

      // Contact
      phoneCountry: (row.phonecty as string) ?? null,
      phone: (row.phone as string) ?? null,
      phone1Country: (row.phone1cty as string) ?? null,
      phone1: (row.phone1 as string) ?? null,
      email: (row.inetmail as string) ?? null,

      // Dates
      accountOpenDate: row.dtacctopen
        ? new Date(row.dtacctopen as string)
        : null,
      accountClosedDate: row.dtacclosed
        ? new Date(row.dtacclosed as string)
        : null,
      dateOfBirth: row.dtbirth ? new Date(row.dtbirth as string) : null,

      // Address
      corrAddr1: (row.corraddr1 as string) ?? null,
      corrAddr2: (row.corraddr2 as string) ?? null,
      corrAddr3: (row.corraddr3 as string) ?? null,
      corrAddr4: (row.corraddr4 as string) ?? null,
      corrAddr5: (row.corraddr5 as string) ?? null,
      corrState: (row.corrstate as string) ?? null,
      corrPostcode: (row.corrpostcd as string) ?? null,
      corrCountry: (row.corrcouty as string) ?? null,

      // Statement
      printStatement: (row.prtstmt as string) ?? null,
    };
  }

  async onModuleDestroy(): Promise<void> {
    await this.pool.end();
    this.logger.log('Redshift connection pool closed');
  }
}
