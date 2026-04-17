import { Card, CardContent, CardHeader, Chip } from '@heroui/react';
import { useParams } from 'react-router';

import { DetailField } from '../../../core/components/DetailField';
import { DetailPageShell } from '../../../core/components/DetailPageShell';
import { instrumentStatusColorMap } from '../../../core/constants/statusColors';
import { PriceHistoryTable } from '../components/PriceHistoryTable';
import { useInstrument, usePriceHistory } from '../hooks/useInstruments';

export default function InstrumentDetailPage() {
  const { id } = useParams();
  const { data: instrument, isLoading } = useInstrument(id!);
  const { data: priceData, isLoading: isPricesLoading } = usePriceHistory(id!);

  return (
    <DetailPageShell
      isLoading={isLoading}
      notFound={!instrument}
      title={instrument?.name ?? 'Instrument'}
      backLabel="Instruments"
      backPath="/instruments"
      detailLabel={instrument?.name}
      notFoundMessage="The instrument could not be found."
    >
      {instrument && (
        <>
          <Card className="mb-6">
            <CardHeader className="flex items-center justify-between">
              <h3 className="text-lg font-semibold">Instrument Information</h3>
              {instrument.status && (
                <Chip
                  color={instrumentStatusColorMap[instrument.status] ?? 'default'}
                  variant="soft"
                  size="sm"
                >
                  {instrument.status}
                </Chip>
              )}
            </CardHeader>
            <CardContent>
              <dl className="grid grid-cols-1 md:grid-cols-3 gap-x-6 gap-y-4">
                <DetailField label="Name">{instrument.name}</DetailField>
                <DetailField label="Short Name">{instrument.shortName}</DetailField>
                <DetailField label="Ticker">{instrument.ticker ?? '-'}</DetailField>
                <DetailField label="ISIN">{instrument.isin ?? '-'}</DetailField>
                <DetailField label="Currency">{instrument.currency ?? '-'}</DetailField>
                <DetailField label="Asset Class">{instrument.assetClass ?? '-'}</DetailField>
                <DetailField label="Product Type">{instrument.productType ?? '-'}</DetailField>
                <DetailField label="Market">{instrument.market ?? '-'}</DetailField>
                <DetailField label="Sector">{instrument.sector ?? '-'}</DetailField>
                <DetailField label="Risk Level">{instrument.riskLevel ?? '-'}</DetailField>
                <DetailField label="Created">
                  {new Date(instrument.createdAt).toLocaleDateString()}
                </DetailField>
              </dl>
            </CardContent>
          </Card>

          <h3 className="text-lg font-semibold mb-4">Price History</h3>
          <PriceHistoryTable prices={priceData?.data ?? []} isLoading={isPricesLoading} />
        </>
      )}
    </DetailPageShell>
  );
}
