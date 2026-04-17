import { useState } from 'react';

import { Chip } from '@heroui/react';
import { BarChart3, Plus, Upload } from 'lucide-react';
import { useNavigate } from 'react-router';

import { PermissionGate } from '../../../core/auth/components/PermissionGate';
import { DataTable, type Column } from '../../../core/components/DataTable';
import { EmptyState } from '../../../core/components/EmptyState';
import { FilterBar } from '../../../core/components/FilterBar';
import { CompatButton as Button } from '../../../core/components/heroui-compat';
import { PageHeader } from '../../../core/components/PageHeader';
import { instrumentStatusColorMap } from '../../../core/constants/statusColors';
import { useListPageParams } from '../../../core/hooks/useListPageParams';
import { ImportInstrumentsModal } from '../components/ImportInstrumentsModal';
import { InstrumentFormModal } from '../components/InstrumentFormModal';
import { useCreateInstrument, useImportInstruments, useInstruments } from '../hooks/useInstruments';
import type { Instrument } from '../types/instrument.types';

const columns: Column<Instrument>[] = [
  { key: 'name', label: 'Name' },
  {
    key: 'ticker',
    label: 'Ticker',
    render: (value) => (value as string) ?? '-',
  },
  {
    key: 'productType',
    label: 'Type',
    render: (value) => (value as string) ?? '-',
  },
  {
    key: 'currency',
    label: 'Currency',
    render: (value) => (value as string) ?? '-',
  },
  {
    key: 'status',
    label: 'Status',
    render: (value) => {
      const status = value as string;
      if (!status) return '-';
      return (
        <Chip color={instrumentStatusColorMap[status] ?? 'default'} variant="soft" size="sm">
          {status}
        </Chip>
      );
    },
  },
];

const assetClassOptions = [
  { label: 'All', value: '' },
  { label: 'Equity', value: 'EQUITY' },
  { label: 'Bond', value: 'BOND' },
  { label: 'REIT', value: 'REIT' },
  { label: 'Commodity', value: 'COMMODITY' },
  { label: 'Cash', value: 'CASH' },
  { label: 'Alternative', value: 'ALTERNATIVE' },
];

const statusOptions = [
  { label: 'All', value: '' },
  { label: 'Active', value: 'active' },
  { label: 'Inactive', value: 'inactive' },
  { label: 'Pending', value: 'pending' },
  { label: 'Suspended', value: 'suspended' },
];

export default function InstrumentListPage() {
  const navigate = useNavigate();
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isImportOpen, setIsImportOpen] = useState(false);

  const {
    filterValues,
    page,
    limit,
    sortBy,
    sortOrder,
    handleFilterChange,
    handleFilterReset,
    handlePageChange,
    handleSortChange,
  } = useListPageParams({ filterKeys: ['search', 'assetClass', 'status'] });

  const { data, isLoading } = useInstruments({
    page,
    limit,
    search: filterValues.search ?? undefined,
    assetClass: (filterValues.assetClass as Instrument['assetClass']) ?? undefined,
    status: (filterValues.status as Instrument['status']) ?? undefined,
    orderBy: sortBy !== 'createdAt' ? sortBy : undefined,
    order: (sortOrder.toUpperCase() as 'ASC' | 'DESC') ?? undefined,
  });

  const createMutation = useCreateInstrument();
  const importMutation = useImportInstruments();

  const handleCreate = (formData: Record<string, string>) => {
    createMutation.mutate(
      { name: formData.name, shortName: formData.shortName, ...formData },
      { onSuccess: () => setIsFormOpen(false) },
    );
  };

  const handleImport = (file: File) => {
    importMutation.mutate({ file }, { onSuccess: () => setIsImportOpen(false) });
  };

  return (
    <div>
      <PageHeader
        title="Instruments"
        description="Manage financial instruments and pricing"
        actions={
          <div className="flex items-center gap-2">
            <PermissionGate permission="instruments:manage">
              <Button
                variant="ghost"
                startContent={<Upload size={16} />}
                onPress={() => setIsImportOpen(true)}
              >
                Import
              </Button>
            </PermissionGate>
            <PermissionGate permission="instruments:create">
              <Button
                color="primary"
                startContent={<Plus size={16} />}
                onPress={() => setIsFormOpen(true)}
              >
                Add Instrument
              </Button>
            </PermissionGate>
          </div>
        }
      />

      <FilterBar
        filters={[
          { key: 'search', label: 'Search', type: 'search', placeholder: 'Search instruments...' },
          { key: 'assetClass', label: 'Asset Class', type: 'select', options: assetClassOptions },
          { key: 'status', label: 'Status', type: 'select', options: statusOptions },
        ]}
        values={filterValues}
        onChange={handleFilterChange}
        onReset={handleFilterReset}
      />

      <DataTable<Instrument>
        columns={columns}
        data={data?.data ?? []}
        isLoading={isLoading}
        rowKey="id"
        onRowClick={(row) => navigate(`/instruments/${row.id}`)}
        pagination={{
          page,
          pageSize: limit,
          total: data?.total ?? 0,
          onPageChange: handlePageChange,
        }}
        sorting={{
          sortBy,
          sortOrder,
          onSortChange: handleSortChange,
        }}
        emptyState={
          <EmptyState
            icon={<BarChart3 />}
            title="No instruments found"
            description="Add instruments or import from CSV to get started."
          />
        }
      />

      <InstrumentFormModal
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        onSubmit={handleCreate}
        isSubmitting={createMutation.isPending}
      />

      <ImportInstrumentsModal
        isOpen={isImportOpen}
        onClose={() => setIsImportOpen(false)}
        onImport={handleImport}
        isImporting={importMutation.isPending}
      />
    </div>
  );
}
