import { randomUUID } from 'crypto';
import Decimal from 'decimal.js';
import { Inject, Logger } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { GenerateAllocationOrdersCommand } from './generate-allocation-orders.command';
import {
  GenerateAllocationOrdersResult,
  GeneratedOrder,
} from './generate-allocation-orders.result';
import {
  OrderStatus,
  TradeSource,
  AccountMovementEntity,
} from '@persistence/entities';
import {
  AccountMovementRepository,
  PriceRepository,
  InstrumentRepository,
  CurrencyRateRepository,
} from '@persistence/repositories';
import { EntityTypes } from '@core/domain/shared/entity-types';
import {
  ID_GENERATOR,
  SUBMISSION_REPOSITORY,
  PORTFOLIO_DETAIL_REPOSITORY,
  FNZ_ORDER_PORT,
} from '@shared/constants/injection-tokens';
import type { IdGeneratorPort } from '@core/application/shared/ports/id-generator.port';
import type { SubmissionRepositoryPort } from '@core/application/questionnaire/ports/submission-repository.port';
import type { PortfolioDetailPort } from '@core/application/portfolio-request/ports/portfolio-detail.port';
import type {
  FnzOrderPort,
  FnzOrderSubmission,
} from '@core/application/trading/ports/fnz-order.port';

@CommandHandler(GenerateAllocationOrdersCommand)
export class GenerateAllocationOrdersHandler
  implements
    ICommandHandler<
      GenerateAllocationOrdersCommand,
      GenerateAllocationOrdersResult
    >
{
  private readonly logger = new Logger(GenerateAllocationOrdersHandler.name);

  constructor(
    @Inject(SUBMISSION_REPOSITORY)
    private readonly submissionRepository: SubmissionRepositoryPort,
    @Inject(PORTFOLIO_DETAIL_REPOSITORY)
    private readonly portfolioDetailRepository: PortfolioDetailPort,
    @Inject(ID_GENERATOR)
    private readonly idGenerator: IdGeneratorPort,
    @Inject(FNZ_ORDER_PORT)
    private readonly fnzOrderPort: FnzOrderPort,
    private readonly movementRepository: AccountMovementRepository,
    private readonly priceRepository: PriceRepository,
    private readonly instrumentRepository: InstrumentRepository,
    private readonly currencyRateRepository: CurrencyRateRepository,
  ) {}

  async execute(
    command: GenerateAllocationOrdersCommand,
  ): Promise<GenerateAllocationOrdersResult> {
    const {
      accountId,
      depositAmount,
      currency,
      fundingRequestId,
      createdBy,
      createdIp,
    } = command;

    // 1. Resolve portfolio via submission
    const submission =
      await this.submissionRepository.findByAccountId(accountId);

    if (!submission?.portfolioId) {
      this.logger.warn(`No portfolio found for account ${accountId}`);
      return new GenerateAllocationOrdersResult(
        0,
        [],
        '',
        'No portfolio assigned to account',
      );
    }

    const portfolioId = submission.portfolioId;
    this.logger.log(
      `Generating allocation orders for account ${accountId}, ` +
        `portfolio ${portfolioId}, deposit ${depositAmount}`,
    );

    // 2. Idempotency check
    const existingMovements =
      await this.movementRepository.findByAccount(accountId);
    const duplicates = existingMovements.filter(
      (m) => m.relDocNo === fundingRequestId && m.transCode === 'BUY',
    );

    if (duplicates.length > 0) {
      this.logger.warn(
        `Orders already exist for funding request ` +
          `${fundingRequestId} — skipping`,
      );
      return new GenerateAllocationOrdersResult(
        0,
        [],
        portfolioId,
        'Orders already generated for this funding request',
      );
    }

    // 3. Load allocation details
    const allocationLines =
      await this.portfolioDetailRepository.findByPortfolioId(portfolioId);
    const activeLines = allocationLines.filter(
      (line) => line.instrumentId != null && line.weightage?.greaterThan(0),
    );

    if (activeLines.length === 0) {
      this.logger.warn(
        `No active allocation lines for portfolio ` + `${portfolioId}`,
      );
      return new GenerateAllocationOrdersResult(
        0,
        [],
        portfolioId,
        'No active allocation lines in portfolio',
      );
    }

    // 4. Generate orders for each allocation line
    const createdMovements: AccountMovementEntity[] = [];
    const submissions: FnzOrderSubmission[] = [];
    const orderDate = new Date();

    for (const line of activeLines) {
      const result = await this.createOrderForLine({
        line,
        depositAmount,
        currency,
        accountId,
        fundingRequestId,
        orderDate,
        createdBy,
        createdIp,
      });

      if (!result) continue;

      createdMovements.push(result.movement);
      submissions.push(result.submission);
    }

    if (createdMovements.length === 0) {
      this.logger.warn('No orders could be generated — all lines skipped');
      return new GenerateAllocationOrdersResult(
        0,
        [],
        portfolioId,
        'No orders generated — insufficient prices or quantities',
      );
    }

    // 5. Submit to FNZ and process responses
    this.logger.log(`Submitting ${submissions.length} orders to FNZ`);
    const fnzResponses = await this.fnzOrderPort.submitOrders(submissions);
    const orders = await this.processOrderResponses(
      createdMovements,
      fnzResponses,
      createdBy,
      createdIp,
    );

    const acceptedCount = orders.filter((o) => o.externalRefCode).length;

    this.logger.log(
      `Generated ${orders.length} orders ` +
        `(${acceptedCount} accepted by FNZ)`,
    );

    return new GenerateAllocationOrdersResult(
      orders.length,
      orders,
      portfolioId,
      `Generated ${orders.length} BUY orders from allocation`,
    );
  }

  private async createOrderForLine(options: {
    line: {
      instrumentId: string | null;
      weightage: Decimal | null;
      name?: string | null;
    };
    depositAmount: Decimal;
    currency: string;
    accountId: string;
    fundingRequestId: string;
    orderDate: Date;
    createdBy: string;
    createdIp?: string | null;
  }): Promise<{
    movement: AccountMovementEntity;
    submission: FnzOrderSubmission;
  } | null> {
    const {
      line,
      depositAmount,
      currency,
      accountId,
      fundingRequestId,
      orderDate,
      createdBy,
      createdIp,
    } = options;
    const instrumentId = line.instrumentId!;
    const weightage = line.weightage!;

    const allocationAmount = depositAmount.mul(weightage);

    const latestPrice =
      await this.priceRepository.findLatestByInstrument(instrumentId);

    if (!latestPrice || latestPrice.closingPrice.isZero()) {
      this.logger.warn(
        `No price available for instrument ${instrumentId} — skipping`,
      );
      return null;
    }

    const price = latestPrice.closingPrice;

    const instrument = await this.instrumentRepository.findById(instrumentId);
    const instrumentCurrency = instrument?.currency ?? null;
    const isCrossCurrency =
      instrumentCurrency != null && instrumentCurrency !== currency;

    let fbCurrRate = new Decimal(1);
    let allocationInTradeCurrency = allocationAmount;

    if (isCrossCurrency) {
      const rate = await this.currencyRateRepository.findLatestByPair(
        currency,
        instrumentCurrency,
      );

      if (!rate) {
        this.logger.warn(
          `No FX rate found for ${currency}→${instrumentCurrency} ` +
            `— skipping instrument ${instrumentId}`,
        );
        return null;
      }

      fbCurrRate = rate.sellRate;
      allocationInTradeCurrency = allocationAmount.mul(fbCurrRate);
    }

    const quantity = allocationInTradeCurrency.div(price).floor();

    if (quantity.isZero()) {
      this.logger.debug(
        `Calculated quantity is 0 for instrument ${instrumentId} — skipping`,
      );
      return null;
    }

    const fAmount = quantity.mul(price);
    const fPrice = price;
    const bPrice = fPrice.div(fbCurrRate);
    const bAmount = fAmount.div(fbCurrRate);
    const fCurrency = instrumentCurrency ?? currency;

    const movementId = await this.idGenerator.generate(
      EntityTypes.ACCOUNT_MOVEMENT,
    );
    const transRefCode = `ORD-${Date.now()}-${randomUUID().substring(0, 6).toUpperCase()}`;
    const transDesc = `BUY ${quantity} units of ${line.name ?? instrumentId}`;

    const movement = await this.movementRepository.create({
      id: movementId,
      tradeSource: TradeSource.INTERNAL,
      accountId,
      lastBizDate: orderDate,
      transRefCode,
      instrumentId,
      fCurrency,
      bCurrency: currency,
      fbCurrRate,
      transCode: 'BUY',
      transSubCode: 'MARKET',
      transDesc,
      quantity,
      fPrice,
      fAmount,
      bPrice,
      bAmount,
      transStatus: OrderStatus.PENDING,
      relDocNo: fundingRequestId,
      createdBy,
      createdIp: createdIp ?? null,
    } as Partial<AccountMovementEntity>);

    return {
      movement,
      submission: {
        orderId: movementId,
        transRefCode,
        accountId,
        instrumentId,
        side: 'BUY',
        quantity: quantity.toString(),
        price: price.toString(),
        currency: fCurrency,
      },
    };
  }

  private async processOrderResponses(
    createdMovements: AccountMovementEntity[],
    fnzResponses: Awaited<ReturnType<FnzOrderPort['submitOrders']>>,
    createdBy: string,
    createdIp?: string | null,
  ): Promise<GeneratedOrder[]> {
    const responseMap = new Map(fnzResponses.map((r) => [r.orderId, r]));
    const orders: GeneratedOrder[] = [];

    for (const movement of createdMovements) {
      const response = responseMap.get(movement.id);
      let externalRefCode: string | undefined;

      if (response?.status === 'ACCEPTED') {
        await this.movementRepository.update(movement.id, {
          eTransCode: response.externalRefCode,
        });
        externalRefCode = response.externalRefCode;
      } else if (response?.status === 'REJECTED') {
        await this.movementRepository.updateStatus(
          movement.id,
          OrderStatus.REJECTED,
          createdBy,
          createdIp ?? undefined,
        );
        this.logger.warn(
          `FNZ rejected order ${movement.id}: ` +
            `${response.message ?? 'no reason'}`,
        );
      }

      orders.push({
        movementId: movement.id,
        instrumentId: movement.instrumentId ?? '',
        quantity: movement.quantity?.toString() ?? '0',
        price: movement.fPrice?.toString() ?? '0',
        amount: movement.fAmount?.toString() ?? '0',
        externalRefCode,
      });
    }

    return orders;
  }
}
