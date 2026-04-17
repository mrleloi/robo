import { Inject, Injectable } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import {
  BulkImportInstrumentsCommand,
  InstrumentImportRow,
} from './bulk-import-instruments.command';
import {
  BulkImportInstrumentsResult,
  BulkImportError,
} from './bulk-import-instruments.result';
import { ID_GENERATOR } from '@shared/constants/injection-tokens';
import { InstrumentRepository } from '@persistence/repositories/abstracts';
import { IdGeneratorPort } from '@core/application/shared/ports/id-generator.port';
import { EntityTypes } from '@core/domain/shared/entity-types';
import {
  AssetClass,
  Market,
  InstrumentType,
  RiskLevel,
  EntityStatus,
  type InstrumentEntity,
} from '@persistence/entities';

@Injectable()
@CommandHandler(BulkImportInstrumentsCommand)
export class BulkImportInstrumentsHandler
  implements
    ICommandHandler<BulkImportInstrumentsCommand, BulkImportInstrumentsResult>
{
  constructor(
    private readonly instrumentRepository: InstrumentRepository,
    @Inject(ID_GENERATOR)
    private readonly idGenerator: IdGeneratorPort,
  ) {}

  async execute(
    command: BulkImportInstrumentsCommand,
  ): Promise<BulkImportInstrumentsResult> {
    const result: BulkImportInstrumentsResult = {
      total: command.instruments.length,
      created: 0,
      updated: 0,
      failed: 0,
      errors: [],
    };

    const toCreate: Partial<InstrumentEntity>[] = [];
    const toUpdate: Array<{ id: string; data: Partial<InstrumentEntity> }> = [];

    for (let i = 0; i < command.instruments.length; i++) {
      const row = command.instruments[i];
      const rowNumber = i + 1;

      const validationErrors = this.validateRow(row, rowNumber);
      if (validationErrors.length > 0) {
        result.errors.push(...validationErrors);
        result.failed++;
        continue;
      }

      const parsed = this.parseRow(row);

      if (command.mode === 'upsert') {
        const existing = await this.instrumentRepository.findByTickerOrIsin(
          row.ticker,
          row.isin,
        );

        if (existing) {
          toUpdate.push({ id: existing.id, data: parsed });
        } else {
          const id = await this.idGenerator.generate(EntityTypes.INSTRUMENT);
          toCreate.push({ id, ...parsed });
        }
      } else {
        const id = await this.idGenerator.generate(EntityTypes.INSTRUMENT);
        toCreate.push({ id, ...parsed });
      }
    }

    if (toCreate.length > 0) {
      await this.instrumentRepository.createMany(toCreate);
      result.created = toCreate.length;
    }

    for (const item of toUpdate) {
      await this.instrumentRepository.update(item.id, item.data);
      result.updated++;
    }

    return result;
  }

  private validateRow(
    row: InstrumentImportRow,
    rowNumber: number,
  ): BulkImportError[] {
    const errors: BulkImportError[] = [];

    if (!row.shortName?.trim()) {
      errors.push({
        row: rowNumber,
        field: 'shortName',
        message: 'shortName is required',
      });
    }

    if (!row.name?.trim()) {
      errors.push({
        row: rowNumber,
        field: 'name',
        message: 'name is required',
      });
    }

    if (row.assetClass && !this.isValidEnum(row.assetClass, AssetClass)) {
      errors.push({
        row: rowNumber,
        field: 'assetClass',
        message: `Invalid assetClass: ${row.assetClass}. Valid values: ${Object.values(AssetClass).join(', ')}`,
      });
    }

    if (row.market && !this.isValidEnum(row.market, Market)) {
      errors.push({
        row: rowNumber,
        field: 'market',
        message: `Invalid market: ${row.market}. Valid values: ${Object.values(Market).join(', ')}`,
      });
    }

    if (row.productType && !this.isValidEnum(row.productType, InstrumentType)) {
      errors.push({
        row: rowNumber,
        field: 'productType',
        message: `Invalid productType: ${row.productType}. Valid values: ${Object.values(InstrumentType).join(', ')}`,
      });
    }

    if (row.riskLevel && !this.isValidEnum(row.riskLevel, RiskLevel)) {
      errors.push({
        row: rowNumber,
        field: 'riskLevel',
        message: `Invalid riskLevel: ${row.riskLevel}. Valid values: ${Object.values(RiskLevel).join(', ')}`,
      });
    }

    if (row.status && !this.isValidEnum(row.status, EntityStatus)) {
      errors.push({
        row: rowNumber,
        field: 'status',
        message: `Invalid status: ${row.status}. Valid values: ${Object.values(EntityStatus).join(', ')}`,
      });
    }

    if (row.expiryDate && isNaN(Date.parse(row.expiryDate))) {
      errors.push({
        row: rowNumber,
        field: 'expiryDate',
        message: `Invalid date format: ${row.expiryDate}`,
      });
    }

    return errors;
  }

  private parseRow(row: InstrumentImportRow): Partial<InstrumentEntity> {
    return {
      shortName: row.shortName.trim(),
      name: row.name.trim(),
      ticker: row.ticker?.trim() || undefined,
      isin: row.isin?.trim() || undefined,
      currency: row.currency?.trim() || undefined,
      size: row.size ? Number(row.size) : undefined,
      expiryDate: row.expiryDate ? new Date(row.expiryDate) : undefined,
      assetClass: row.assetClass as AssetClass | undefined,
      market: row.market as Market | undefined,
      productClass: row.productClass?.trim() || undefined,
      productType: row.productType as InstrumentType | undefined,
      sector: row.sector?.trim() || undefined,
      riskLevel: row.riskLevel as RiskLevel | undefined,
      status: (row.status as EntityStatus) ?? EntityStatus.ACTIVE,
    };
  }

  private isValidEnum<T extends object>(value: string, enumObj: T): boolean {
    return Object.values(enumObj).includes(value as T[keyof T]);
  }
}
