import { randomUUID } from 'crypto';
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
  ) {}

  async execute(
    command: GenerateAllocationOrdersCommand,
  ): Promise<GenerateAllocationOrdersResult> {
    const { accountId, fundingRequestId } = command;

    // 1. Resolve portfolio via submission
    const portfolioId = await this.resolvePortfolioId(accountId);
    if (!portfolioId) {
      return GenerateAllocationOrdersResult.empty(
        '',
        'No portfolio assigned to account',
      );
    }

    this.logger.log(
      `Generating allocation orders for account ${accountId}, ` +
        `portfolio ${portfolioId}, deposit ${command.depositAmount}`,
    );

    // 2. Idempotency check
    const hasDuplicates = await this.hasDuplicateOrders(
      accountId,
      fundingRequestId,
    );
    if (hasDuplicates) {
      return GenerateAllocationOrdersResult.empty(
        portfolioId,
        'Orders already generated for this funding request',
      );
    }

    // 3. Load allocation details
    const activeLines = await this.loadActiveAllocationLines(portfolioId);
    if (activeLines.length === 0) {
      this.logger.warn(
        `No active allocation lines for portfolio ` + `${portfolioId}`,
      );
      return GenerateAllocationOrdersResult.empty(
        portfolioId,
        'No active allocation lines in portfolio',
      );
    }

    return this.generateAndSubmitOrders(command, activeLines, portfolioId);
  }

  private async resolvePortfolioId(accountId: string): Promise<string | null> {
    const submission =
      await this.submissionRepository.findByAccountId(accountId);

    if (!submission?.portfolioId) {
      this.logger.warn(`No portfolio found for account ${accountId}`);
      return null;
    }

    return submission.portfolioId;
  }

  private async generateAndSubmitOrders(
    command: GenerateAllocationOrdersCommand,
    activeLines: Awaited<ReturnType<typeof this.loadActiveAllocationLines>>,
    portfolioId: string,
  ): Promise<GenerateAllocationOrdersResult> {
    const {
      depositAmount,
      accountId,
      currency,
      fundingRequestId,
      createdBy,
      createdIp,
    } = command;

    const { createdMovements, submissions } =
      await this.createOrdersForAllocationLines(
        activeLines,
        depositAmount,
        accountId,
        currency,
        fundingRequestId,
        createdBy,
        createdIp,
      );

    if (createdMovements.length === 0) {
      this.logger.warn('No orders could be generated — all lines skipped');
      return GenerateAllocationOrdersResult.empty(
        portfolioId,
        'No orders generated — insufficient prices or quantities',
      );
    }

    const orders = await this.submitAndReconcileOrders(
      createdMovements,
      submissions,
      createdBy,
      createdIp,
    );

    return new GenerateAllocationOrdersResult(
      orders.length,
      orders,
      portfolioId,
      `Generated ${orders.length} BUY orders from allocation`,
    );
  }

  private async hasDuplicateOrders(
    accountId: string,
    fundingRequestId: string,
  ): Promise<boolean> {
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
      return true;
    }
    return false;
  }

  private async loadActiveAllocationLines(portfolioId: string) {
    const allocationLines =
      await this.portfolioDetailRepository.findByPortfolioId(portfolioId);
    return allocationLines.filter(
      (line) => line.instrumentId != null && line.weightage?.greaterThan(0),
    );
  }

  private async createOrdersForAllocationLines(
    activeLines: Awaited<ReturnType<typeof this.loadActiveAllocationLines>>,
    depositAmount: GenerateAllocationOrdersCommand['depositAmount'],
    accountId: string,
    currency: string,
    fundingRequestId: string,
    createdBy: string,
    createdIp?: string,
  ) {
    const createdMovements: AccountMovementEntity[] = [];
    const submissions: FnzOrderSubmission[] = [];
    const orderDate = new Date();

    for (const line of activeLines) {
      const result = await this.createOrderForLine({
        line,
        depositAmount,
        accountId,
        currency,
        fundingRequestId,
        createdBy,
        createdIp,
        orderDate,
      });

      if (result) {
        createdMovements.push(result.movement);
        submissions.push(result.submission);
      }
    }

    return { createdMovements, submissions };
  }

  private async createOrderForLine(opts: {
    line: { instrumentId: string | null; weightage: any; name?: string | null };
    depositAmount: GenerateAllocationOrdersCommand['depositAmount'];
    accountId: string;
    currency: string;
    fundingRequestId: string;
    createdBy: string;
    createdIp: string | undefined;
    orderDate: Date;
  }): Promise<{
    movement: AccountMovementEntity;
    submission: FnzOrderSubmission;
  } | null> {
    const {
      line,
      depositAmount,
      accountId,
      currency,
      fundingRequestId,
      createdBy,
      createdIp,
      orderDate,
    } = opts;
    if (!line.instrumentId || !line.weightage) {
      return null;
    }
    const instrumentId = line.instrumentId;
    const weightage = line.weightage;
    const allocationAmount = depositAmount.mul(weightage);

    const latestPrice =
      await this.priceRepository.findLatestByInstrument(instrumentId);

    if (!latestPrice || latestPrice.closingPrice.isZero()) {
      this.logger.warn(
        `No price available for instrument ` + `${instrumentId} — skipping`,
      );
      return null;
    }

    const price = latestPrice.closingPrice;
    const quantity = allocationAmount.div(price).floor();

    if (quantity.isZero()) {
      this.logger.debug(
        `Calculated quantity is 0 for instrument ` +
          `${instrumentId} — skipping`,
      );
      return null;
    }

    const orderAmount = quantity.mul(price);
    const movementId = await this.idGenerator.generate(
      EntityTypes.ACCOUNT_MOVEMENT,
    );
    const transRefCode =
      `ORD-${Date.now()}-` + `${randomUUID().substring(0, 6).toUpperCase()}`;
    const transDesc =
      `BUY ${quantity} units of ` + `${line.name ?? instrumentId}`;

    const movement = await this.movementRepository.create({
      id: movementId,
      tradeSource: TradeSource.INTERNAL,
      accountId,
      lastBizDate: orderDate,
      transRefCode,
      instrumentId,
      fCurrency: currency,
      bCurrency: currency,
      transCode: 'BUY',
      transSubCode: 'MARKET',
      transDesc,
      quantity,
      fPrice: price,
      fAmount: orderAmount,
      bPrice: price,
      bAmount: orderAmount,
      transStatus: OrderStatus.PENDING,
      relDocNo: fundingRequestId,
      createdBy,
      createdIp: createdIp ?? undefined,
    });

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
        currency,
      },
    };
  }

  private async submitAndReconcileOrders(
    createdMovements: AccountMovementEntity[],
    submissions: FnzOrderSubmission[],
    createdBy: string,
    createdIp?: string,
  ): Promise<GeneratedOrder[]> {
    this.logger.log(`Submitting ${submissions.length} orders to FNZ`);
    const fnzResponses = await this.fnzOrderPort.submitOrders(submissions);
    const responseMap = new Map(fnzResponses.map((r) => [r.orderId, r]));

    const orders: GeneratedOrder[] = [];

    for (const movement of createdMovements) {
      const order = await this.reconcileMovementWithFnzResponse(
        movement,
        responseMap,
        createdBy,
        createdIp,
      );
      orders.push(order);
    }

    const acceptedCount = orders.filter((o) => o.externalRefCode).length;
    this.logger.log(
      `Generated ${orders.length} orders ` +
        `(${acceptedCount} accepted by FNZ)`,
    );

    return orders;
  }

  private async reconcileMovementWithFnzResponse(
    movement: AccountMovementEntity,
    responseMap: Map<string, any>,
    createdBy: string,
    createdIp?: string,
  ): Promise<GeneratedOrder> {
    const response = responseMap.get(movement.id);
    const externalRefCode = await this.processFnzResponse(
      movement.id,
      response,
      createdBy,
      createdIp,
    );

    return this.buildGeneratedOrder(movement, externalRefCode);
  }

  private async processFnzResponse(
    movementId: string,
    response: any,
    createdBy: string,
    createdIp?: string,
  ): Promise<string | undefined> {
    if (response?.status === 'ACCEPTED') {
      await this.movementRepository.update(movementId, {
        eTransCode: response.externalRefCode,
      });
      return response.externalRefCode;
    }

    if (response?.status === 'REJECTED') {
      await this.movementRepository.updateStatus(
        movementId,
        OrderStatus.REJECTED,
        createdBy,
        createdIp,
      );
      this.logger.warn(
        `FNZ rejected order ${movementId}: ` +
          `${response.message ?? 'no reason'}`,
      );
    }

    return undefined;
  }

  private buildGeneratedOrder(
    movement: AccountMovementEntity,
    externalRefCode?: string,
  ): GeneratedOrder {
    return {
      movementId: movement.id,
      instrumentId: movement.instrumentId ?? '',
      quantity: movement.quantity?.toString() ?? '0',
      price: movement.fPrice?.toString() ?? '0',
      amount: movement.fAmount?.toString() ?? '0',
      externalRefCode,
    };
  }
}
