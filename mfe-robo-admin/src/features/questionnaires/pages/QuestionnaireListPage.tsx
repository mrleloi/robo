import { ClipboardList } from 'lucide-react';
import { useNavigate } from 'react-router';

import { DataTable, type Column } from '../../../core/components/DataTable';
import { EmptyState } from '../../../core/components/EmptyState';
import { FilterBar } from '../../../core/components/FilterBar';
import { PageHeader } from '../../../core/components/PageHeader';
import { useListPageParams } from '../../../core/hooks/useListPageParams';
import { useQuestionnaires } from '../hooks/useQuestionnaires';
import type { Questionnaire } from '../types/questionnaire.types';

const columns: Column<Questionnaire>[] = [
  {
    key: 'displayName',
    label: 'Title',
    render: (value, row) => (value as string) ?? row.name,
  },
  {
    key: 'questionCount',
    label: 'Questions',
    render: (value) => String(value ?? 0),
  },
  {
    key: 'updatedAt',
    label: 'Updated',
    render: (value, row) => {
      const date = (value as string) ?? row.createdAt;
      return date ? new Date(date).toLocaleDateString() : '-';
    },
  },
];

export default function QuestionnaireListPage() {
  const navigate = useNavigate();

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
  } = useListPageParams({ filterKeys: ['search'] });

  const { data, isLoading } = useQuestionnaires({
    page,
    limit,
    search: filterValues.search || undefined,
    orderBy: sortBy !== 'createdAt' ? sortBy : undefined,
    order: (sortOrder.toUpperCase() as 'ASC' | 'DESC') ?? undefined,
  });

  return (
    <div>
      <PageHeader title="Questionnaires" description="Manage risk assessment questionnaires" />

      <FilterBar
        filters={[
          {
            key: 'search',
            label: 'Search',
            type: 'search',
            placeholder: 'Search questionnaires...',
          },
        ]}
        values={filterValues}
        onChange={handleFilterChange}
        onReset={handleFilterReset}
      />

      <DataTable<Questionnaire>
        columns={columns}
        data={data?.data ?? []}
        isLoading={isLoading}
        rowKey="id"
        onRowClick={(row) => navigate(`/questionnaires/${row.name}`)}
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
            icon={<ClipboardList />}
            title="No questionnaires found"
            description="Questionnaires will appear here."
          />
        }
      />
    </div>
  );
}
