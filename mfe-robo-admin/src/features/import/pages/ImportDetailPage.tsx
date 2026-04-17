import { Card, CardContent, CardHeader, Chip } from '@heroui/react';
import { useParams, useSearchParams } from 'react-router';

import { DataTable, type Column } from '../../../core/components/DataTable';
import { DetailField } from '../../../core/components/DetailField';
import { DetailPageShell } from '../../../core/components/DetailPageShell';
import { EmptyState } from '../../../core/components/EmptyState';
import { importStatusColorMap } from '../../../core/constants/statusColors';
import { useImportBatch, useImportBatchDetails } from '../hooks/useImport';
import type { ImportBatchDetail } from '../types/import.types';

const columns: Column<ImportBatchDetail>[] = [
  { key: 'rowNumber', label: 'Row' },
  {
    key: 'status',
    label: 'Status',
    render: (value) => {
      const status = value as string;
      return (
        <Chip color={importStatusColorMap[status] ?? 'default'} variant="soft" size="sm">
          {status}
        </Chip>
      );
    },
  },
  {
    key: 'errorMessage',
    label: 'Error Message',
    render: (value) => {
      const msg = value as string | undefined;
      return msg ? <span className="text-danger">{msg}</span> : '-';
    },
  },
];

export default function ImportDetailPage() {
  const { batchId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const page = Number(searchParams.get('page') ?? '1');
  const limit = 10;

  const { data: batch, isLoading: isBatchLoading } = useImportBatch(batchId!);
  const { data: details, isLoading: isDetailsLoading } = useImportBatchDetails(batchId!, {
    page,
    limit,
  });

  const handlePageChange = (newPage: number) => {
    const params = new URLSearchParams(searchParams);
    params.set('page', String(newPage));
    setSearchParams(params);
  };

  return (
    <DetailPageShell
      isLoading={isBatchLoading}
      notFound={!batch}
      title={batch ? `Import: ${batch.fileName}` : 'Import Detail'}
      backLabel="Import"
      backPath="/import"
      detailLabel={batch?.fileName}
      notFoundMessage="The import batch could not be found."
    >
      {batch && (
        <>
          <Card className="mb-6">
            <CardHeader className="flex items-center justify-between">
              <h3 className="text-lg font-semibold">Batch Information</h3>
              <Chip
                color={importStatusColorMap[batch.status] ?? 'default'}
                variant="soft"
                size="sm"
              >
                {batch.status}
              </Chip>
            </CardHeader>
            <CardContent>
              <dl className="grid grid-cols-1 md:grid-cols-3 gap-x-6 gap-y-4">
                <DetailField label="Type">{batch.type}</DetailField>
                <DetailField label="File">{batch.fileName}</DetailField>
                <DetailField label="Total Records">{batch.totalRecords}</DetailField>
                <DetailField label="Success" valueClassName="text-success">
                  {batch.successRecords}
                </DetailField>
                <DetailField label="Errors" valueClassName="text-danger">
                  {batch.errorRecords}
                </DetailField>
                <DetailField label="Created By">{batch.createdBy}</DetailField>
                <DetailField label="Created At">
                  {new Date(batch.createdAt).toLocaleString()}
                </DetailField>
                {batch.completedAt && (
                  <DetailField label="Completed At">
                    {new Date(batch.completedAt).toLocaleString()}
                  </DetailField>
                )}
              </dl>
            </CardContent>
          </Card>

          <h3 className="text-lg font-semibold mb-4">Row Details</h3>
          <DataTable<ImportBatchDetail>
            columns={columns}
            data={details?.data ?? []}
            isLoading={isDetailsLoading}
            rowKey="id"
            pagination={{
              page,
              pageSize: limit,
              total: details?.total ?? 0,
              onPageChange: handlePageChange,
            }}
            emptyState={
              <EmptyState title="No details" description="No row-level details available." />
            }
          />
        </>
      )}
    </DetailPageShell>
  );
}
