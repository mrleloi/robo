import { Inject, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  PortfolioEntity,
  PortfolioDetailEntity,
  InstrumentEntity,
  CompanyEntity,
} from '@persistence/entities';
import { portfolioSeedData } from './portfolio-seed.data';
import { ID_GENERATOR } from '@shared/constants/injection-tokens';
import type { IdGeneratorPort } from '@core/application/shared/ports/id-generator.port';
import { EntityTypes } from '@core/domain/shared/entity-types';
import { Decimal } from 'decimal.js';

@Injectable()
export class PortfolioSeedService {
  constructor(
    @InjectRepository(PortfolioEntity)
    private readonly portfolioRepository: Repository<PortfolioEntity>,
    @InjectRepository(PortfolioDetailEntity)
    private readonly portfolioDetailRepository: Repository<PortfolioDetailEntity>,
    @InjectRepository(InstrumentEntity)
    private readonly instrumentRepository: Repository<InstrumentEntity>,
    @InjectRepository(CompanyEntity)
    private readonly companyRepository: Repository<CompanyEntity>,
    @Inject(ID_GENERATOR)
    private readonly idGenerator: IdGeneratorPort,
  ) {}

  /**
   * Seed portfolios with their details.
   * Requires instruments and company to be seeded first.
   */
  async run() {
    console.log('  Seeding portfolios...');

    const count = await this.portfolioRepository.count();

    if (count > 0) {
      console.log('  Portfolios already exist. Skipping portfolio seeding.');
      return;
    }

    // Build instrument lookup map by ISIN for efficient reference
    const instruments = await this.instrumentRepository.find();
    const instrumentMap = new Map<string, InstrumentEntity>();
    for (const instrument of instruments) {
      if (instrument.isin) {
        instrumentMap.set(instrument.isin, instrument);
      }
    }

    for (const portfolioData of portfolioSeedData) {
      // Find company by name
      const company = await this.companyRepository.findOne({
        where: { name: portfolioData.companyName },
      });

      if (!company) {
        console.log(
          `    Skipping portfolio ${portfolioData.name}: Company ${portfolioData.companyName} not found`,
        );
        continue;
      }

      // Check if portfolio already exists
      const existingPortfolio = await this.portfolioRepository.findOne({
        where: { name: portfolioData.name, companyId: company.id },
      });

      if (existingPortfolio) {
        console.log(`    Portfolio already exists: ${portfolioData.name}`);
        continue;
      }

      // Generate portfolio ID
      const portfolioId = await this.idGenerator.generate(
        EntityTypes.PORTFOLIO,
      );

      // Create portfolio
      const portfolio = this.portfolioRepository.create({
        id: portfolioId,
        name: portfolioData.name,
        description: portfolioData.description,
        riskLevel: portfolioData.riskLevel,
        companyId: company.id,
      });

      await this.portfolioRepository.save(portfolio);
      console.log(
        `    Created portfolio: ${portfolioId} - ${portfolioData.name}`,
      );

      // Create portfolio details
      let lineId = 1;
      for (const detailData of portfolioData.details) {
        const instrument = instrumentMap.get(detailData.isin);

        if (!instrument) {
          console.log(
            `      Skipping detail: Instrument with ISIN ${detailData.isin} not found`,
          );
          continue;
        }

        const detailId = await this.idGenerator.generate(
          EntityTypes.PORTFOLIO_DETAIL,
        );

        const detail = this.portfolioDetailRepository.create({
          id: detailId,
          portfolioId: portfolioId,
          lineId: lineId,
          name: detailData.name,
          instrumentId: instrument.id,
          assetClass: detailData.assetClass,
          market: detailData.market,
          weightage: new Decimal(detailData.weightage),
        });

        await this.portfolioDetailRepository.save(detail);
        console.log(
          `      Added detail: Line ${lineId} - ${detailData.name} (${(detailData.weightage * 100).toFixed(1)}%)`,
        );

        lineId++;
      }
    }

    console.log('  Portfolio seeding completed!');
  }

  /**
   * Clear all portfolio data for refresh seeding.
   * Deletes details first due to foreign key constraint.
   */
  async clear() {
    console.log('  Clearing portfolios...');

    // Delete details first (FK to portfolio)
    await this.portfolioDetailRepository
      .createQueryBuilder()
      .delete()
      .execute();
    console.log('    Cleared portfolio details');

    // Then delete portfolios
    await this.portfolioRepository.createQueryBuilder().delete().execute();
    console.log('    Cleared portfolios');
  }
}
