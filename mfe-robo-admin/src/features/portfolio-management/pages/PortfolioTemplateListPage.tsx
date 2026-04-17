import { useState } from 'react';

import { FileText, Plus } from 'lucide-react';
import { useNavigate } from 'react-router';

import { PermissionGate } from '../../../core/auth/components/PermissionGate';
import { DataTable, type Column } from '../../../core/components/DataTable';
import { EmptyState } from '../../../core/components/EmptyState';
import { FilterBar } from '../../../core/components/FilterBar';
import { CompatButton as Button } from '../../../core/components/heroui-compat';
import { PageHeader } from '../../../core/components/PageHeader';
import { useListPageParams } from '../../../core/hooks/useListPageParams';
import {
  renderOptionalText,
  renderRiskLevel,
  riskLevelOptions,
} from '../../../core/utils/columnRenderers';
import { TemplateFormModal } from '../components/TemplateFormModal';
import { usePortfolioTemplates } from '../hooks/usePortfolioTemplates';
import type { PortfolioTemplate } from '../types/portfolio-template.types';

const columns: Column<PortfolioTemplate>[] = [
  { key: 'name', label: 'Name', render: renderOptionalText },
  { key: 'riskLevel', label: 'Risk Level', render: renderRiskLevel },
  {
    key: 'createdAt',
    label: 'Created',
    render: (value) => new Date(value as string).toLocaleDateString(),
  },
];

export default function PortfolioTemplateListPage() {
  const navigate = useNavigate();
  const [isFormOpen, setIsFormOpen] = useState(false);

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
  } = useListPageParams({ filterKeys: ['search', 'riskLevel'] });

  const { data, isLoading } = usePortfolioTemplates({
    page,
    limit,
    search: filterValues.search || undefined,
    riskLevel: filterValues.riskLevel || undefined,
    orderBy: sortBy !== 'createdAt' ? sortBy : undefined,
    order: (sortOrder.toUpperCase() as 'ASC' | 'DESC') ?? undefined,
  });

  return (
    <div>
      <PageHeader
        title="Portfolio Templates"
        description="Manage portfolio templates and allocations"
        actions={
          <PermissionGate permission="portfolio-templates:create">
            <Button
              color="primary"
              startContent={<Plus size={16} />}
              onPress={() => setIsFormOpen(true)}
            >
              Add Template
            </Button>
          </PermissionGate>
        }
      />

      <FilterBar
        filters={[
          {
            key: 'search',
            label: 'Search',
            type: 'search',
            placeholder: 'Search templates...',
          },
          {
            key: 'riskLevel',
            label: 'Risk Level',
            type: 'select',
            options: riskLevelOptions,
          },
        ]}
        values={filterValues}
        onChange={handleFilterChange}
        onReset={handleFilterReset}
      />

      <DataTable<PortfolioTemplate>
        columns={columns}
        data={data?.data ?? []}
        isLoading={isLoading}
        rowKey="id"
        onRowClick={(row) => navigate(`/portfolio-templates/${row.id}`)}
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
            icon={<FileText />}
            title="No portfolio templates"
            description="Create your first portfolio template to get started."
          />
        }
      />

      <TemplateFormModal isOpen={isFormOpen} onClose={() => setIsFormOpen(false)} />
    </div>
  );
}
