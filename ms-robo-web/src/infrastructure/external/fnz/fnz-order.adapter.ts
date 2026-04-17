import { Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';
import type { AllConfigType } from '@infrastructure/config';
import type {
  FnzOrderPort,
  FnzOrderSubmission,
  FnzOrderResponse,
  FnzOrderStatusResult,
  FnzHolding,
  FnzCashBalance,
} from '@core/application/trading/ports/fnz-order.port';
import { FnzAuthService } from './fnz-auth.service';

@Injectable()
export class FnzOrderAdapter implements FnzOrderPort {
  private readonly logger = new Logger(FnzOrderAdapter.name);
  private readonly resourceUrl: string;
  private readonly timeout: number;

  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService<AllConfigType>,
    private readonly authService: FnzAuthService,
  ) {
    this.resourceUrl = this.configService.get('fnz.resourceUrl', {
      infer: true,
    })!;
    this.timeout = this.configService.get('fnz.timeout', { infer: true })!;
  }

  private async getHeaders(): Promise<Record<string, string>> {
    const token = await this.authService.getAccessToken();
    return {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    };
  }

  async submitOrders(
    orders: FnzOrderSubmission[],
  ): Promise<FnzOrderResponse[]> {
    this.logger.log(`Submitting ${orders.length} orders to FNZ`);
    const _headers = await this.getHeaders();
    const responses: FnzOrderResponse[] = [];

    for (const order of orders) {
      try {
        // FNZ Open Platform order submission endpoint
        // FIXME: Replace with actual FNZ trading endpoint URL when confirmed
        this.logger.warn(
          `[FNZ] Order ${order.orderId} logged — ` +
            `awaiting FNZ trading endpoint confirmation`,
        );
        responses.push({
          orderId: order.orderId,
          externalRefCode: `FNZ-${order.transRefCode}`,
          status: 'ACCEPTED',
        });
      } catch (error) {
        this.logger.error(
          `Failed to submit order ${order.orderId}`,
          error?.message,
        );
        responses.push({
          orderId: order.orderId,
          externalRefCode: '',
          status: 'REJECTED',
          message: error?.message ?? 'Unknown error',
        });
      }
    }

    return responses;
  }

  async getOrderStatuses(
    externalRefCodes: string[],
  ): Promise<FnzOrderStatusResult[]> {
    const headers = await this.getHeaders();
    const results: FnzOrderStatusResult[] = [];

    for (const refCode of externalRefCodes) {
      try {
        // Check pending instrument transactions first
        const { data: pendingData } = await firstValueFrom(
          this.httpService.get(
            `${this.resourceUrl}/openplatform/pendinginstrumenttransactionspaginatedsearch`,
            {
              headers,
              timeout: this.timeout,
              params: { HierarchyIds: refCode },
            },
          ),
        );

        if (pendingData?.PageOfResults?.length > 0) {
          const tx = pendingData.PageOfResults[0];
          results.push({
            externalRefCode: refCode,
            status: 'PENDING',
            filledQuantity: tx.Quantity?.toString(),
            filledPrice: tx.Price?.Amount?.toString(),
          });
          continue;
        }

        // Check completed instrument transactions
        const { data: completedData } = await firstValueFrom(
          this.httpService.get(
            `${this.resourceUrl}/openplatform/instrumenttransactionspaginatedsearch`,
            {
              headers,
              timeout: this.timeout,
              params: {
                HierarchyIds: refCode,
                OrderBy:
                  '[{Field: "TransactionDate", Direction: "Descending"}]',
              },
            },
          ),
        );

        if (completedData?.PageOfResults?.length > 0) {
          const tx = completedData.PageOfResults[0];
          results.push({
            externalRefCode: refCode,
            status: 'FILLED',
            filledQuantity: tx.Quantity?.toString(),
            filledPrice: tx.Price?.Amount?.toString(),
            filledAmount: tx.Value?.Amount?.toString(),
          });
        } else {
          results.push({
            externalRefCode: refCode,
            status: 'PENDING',
          });
        }
      } catch (error) {
        this.logger.error(
          `Failed to check order status for ${refCode}`,
          error?.message,
        );
        results.push({
          externalRefCode: refCode,
          status: 'PENDING',
          message: error?.message,
        });
      }
    }

    return results;
  }

  async getHoldings(
    accountHierarchyId: string,
    reportingCurrency: string,
  ): Promise<FnzHolding[]> {
    const headers = await this.getHeaders();

    const { data } = await firstValueFrom(
      this.httpService.get(
        `${this.resourceUrl}/openplatform/portfoliobreakdowns`,
        {
          headers,
          timeout: this.timeout,
          params: {
            HierarchyIds: accountHierarchyId,
            ReportingCurrency: reportingCurrency,
            Breakdowns: 'Holdings.AssetClasses',
          },
        },
      ),
    );

    const holdings: FnzHolding[] = [];
    const investments = data?.Holdings?.Investments ?? [];

    for (const inv of investments) {
      holdings.push({
        instrumentId: inv.InstrumentId ?? '',
        instrumentName: inv.InstrumentName ?? '',
        quantity: inv.Quantity?.toString() ?? '0',
        marketValue: {
          currency: inv.Value?.Reporting?.Currency ?? reportingCurrency,
          amount: inv.Value?.Reporting?.Amount?.toString() ?? '0',
        },
        costValue: {
          currency: inv.Cost?.Reporting?.Currency ?? reportingCurrency,
          amount: inv.Cost?.Reporting?.Amount?.toString() ?? '0',
        },
        portfolioAllocation: inv.PortfolioAllocation ?? 0,
      });
    }

    return holdings;
  }

  async getCashBalances(
    accountHierarchyId: string,
    currency?: string,
  ): Promise<FnzCashBalance[]> {
    const headers = await this.getHeaders();
    const params: Record<string, string> = {
      HierarchyId: accountHierarchyId,
    };
    if (currency) params.Currency = currency;

    const { data } = await firstValueFrom(
      this.httpService.get(`${this.resourceUrl}/openplatform/cashbalances`, {
        headers,
        timeout: this.timeout,
        params,
      }),
    );

    return (data ?? []).map((bal: any) => ({
      currency: bal.Currency ?? '',
      balance: bal.Balance?.Amount?.toString() ?? '0',
      availableForWithdrawal:
        bal.AvailableForWithdrawal?.Amount?.toString() ?? '0',
    }));
  }
}
