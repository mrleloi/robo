import { useState } from 'react';

import { Download, FileText } from 'lucide-react';
import { useParams } from 'react-router';

import { PermissionGate } from '../../../core/auth/components/PermissionGate';
import { DataTable, type Column } from '../../../core/components/DataTable';
import { EmptyState } from '../../../core/components/EmptyState';
import {
  CompatButton as Button,
  CompatInput as Input,
} from '../../../core/components/heroui-compat';
import { PageHeader } from '../../../core/components/PageHeader';
import { REPORT_COLUMNS, REPORT_TYPES } from '../types/report.types';

export default function ReportViewerPage() {
  const { reportType } = useParams();
  const report = REPORT_TYPES.find((r) => r.id === reportType);
  const reportColumns = REPORT_COLUMNS[reportType ?? ''] ?? [];

  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const columns: Column<Record<string, unknown>>[] = reportColumns.map((col) => ({
    key: col.key,
    label: col.label,
    render: (value) => String(value ?? '-'),
  }));

  if (!report) {
    return (
      <div>
        <PageHeader
          title="Report Not Found"
          breadcrumbs={[{ label: 'Reports', path: '/reports' }, { label: 'Not Found' }]}
        />
        <p className="text-default-500">The requested report type was not found.</p>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title={report.name}
        breadcrumbs={[{ label: 'Reports', path: '/reports' }, { label: report.name }]}
        description={report.description}
        actions={
          <PermissionGate permission="reports:export">
            <Button variant="ghost" startContent={<Download size={16} />}>
              Export CSV
            </Button>
          </PermissionGate>
        }
      />

      <div className="flex items-end gap-3 mb-4">
        <Input
          type="date"
          label="From"
          value={dateFrom}
          onValueChange={setDateFrom}
          className="w-48"
        />
        <Input type="date" label="To" value={dateTo} onValueChange={setDateTo} className="w-48" />
        <Button size="sm" color="primary">
          Generate
        </Button>
      </div>

      <DataTable<Record<string, unknown>>
        columns={columns}
        data={[]}
        isLoading={false}
        rowKey="id"
        emptyState={
          <EmptyState
            icon={<FileText />}
            title="No report data"
            description="Select date range and click Generate to view report data."
          />
        }
      />
    </div>
  );
}
