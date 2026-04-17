import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { DataTable, type Column } from './DataTable';

interface TestRow {
  id: string;
  name: string;
  status: string;
}

const columns: Column<TestRow>[] = [
  { key: 'name', label: 'Name' },
  { key: 'status', label: 'Status' },
];

const data: TestRow[] = [
  { id: '1', name: 'Item 1', status: 'active' },
  { id: '2', name: 'Item 2', status: 'inactive' },
];

describe('DataTable', () => {
  it('renders loading state', () => {
    const { container } = render(<DataTable columns={columns} data={[]} isLoading={true} />);
    expect(container.querySelector('.animate-pulse')).toBeInTheDocument();
  });

  it('renders empty state when no data', () => {
    render(<DataTable columns={columns} data={[]} />);
    expect(screen.getByText('No data')).toBeInTheDocument();
  });

  it('renders custom empty state', () => {
    render(<DataTable columns={columns} data={[]} emptyState={<div>Custom empty</div>} />);
    expect(screen.getByText('Custom empty')).toBeInTheDocument();
  });

  it('renders data rows', () => {
    render(<DataTable columns={columns} data={data} rowKey="id" />);
    expect(screen.getByText('Item 1')).toBeInTheDocument();
    expect(screen.getByText('Item 2')).toBeInTheDocument();
  });

  it('renders column headers', () => {
    render(<DataTable columns={columns} data={data} />);
    expect(screen.getByText('Name')).toBeInTheDocument();
    expect(screen.getByText('Status')).toBeInTheDocument();
  });

  it('renders with custom render function', () => {
    const columnsWithRender: Column<TestRow>[] = [
      { key: 'name', label: 'Name' },
      {
        key: 'status',
        label: 'Status',
        render: (value) => <span data-testid="custom">{String(value).toUpperCase()}</span>,
      },
    ];
    render(<DataTable columns={columnsWithRender} data={data} rowKey="id" />);
    expect(screen.getAllByTestId('custom')).toHaveLength(2);
  });

  it('renders with sorting', () => {
    const onSortChange = vi.fn();
    render(
      <DataTable
        columns={columns}
        data={data}
        rowKey="id"
        sorting={{ sortBy: 'name', sortOrder: 'asc', onSortChange }}
      />,
    );
    // Sort buttons should be rendered
    const sortButtons = screen.getAllByRole('button');
    expect(sortButtons.length).toBeGreaterThan(0);
  });

  it('handles sort click', () => {
    const onSortChange = vi.fn();
    render(
      <DataTable
        columns={columns}
        data={data}
        rowKey="id"
        sorting={{ sortBy: 'name', sortOrder: 'asc', onSortChange }}
      />,
    );
    // Click the Name sort button
    const sortButtons = screen.getAllByRole('button');
    sortButtons[0].click();
    expect(onSortChange).toHaveBeenCalledWith('name', 'desc');
  });

  it('handles sort click on different column', () => {
    const onSortChange = vi.fn();
    render(
      <DataTable
        columns={columns}
        data={data}
        rowKey="id"
        sorting={{ sortBy: 'name', sortOrder: 'asc', onSortChange }}
      />,
    );
    const sortButtons = screen.getAllByRole('button');
    sortButtons[1].click(); // Click Status
    expect(onSortChange).toHaveBeenCalledWith('status', 'asc');
  });

  it('renders with pagination', () => {
    const onPageChange = vi.fn();
    render(
      <DataTable
        columns={columns}
        data={data}
        rowKey="id"
        pagination={{ page: 1, pageSize: 10, total: 25, onPageChange }}
      />,
    );
    // Pagination should show "Showing X to Y of Z results"
    expect(screen.getByText(/Showing/)).toBeInTheDocument();
  });

  // Note: Selectable row tests are skipped because HeroUI's Table + Checkbox
  // requires react-aria-components slot context that can't be replicated in unit tests.

  it('renders with onRowClick callback', () => {
    const onRowClick = vi.fn();
    render(<DataTable columns={columns} data={data} rowKey="id" onRowClick={onRowClick} />);
    expect(screen.getByText('Item 1')).toBeInTheDocument();
  });

  it('uses function rowKey', () => {
    render(<DataTable columns={columns} data={data} rowKey={(row: TestRow) => `key-${row.id}`} />);
    expect(screen.getByText('Item 1')).toBeInTheDocument();
  });

  it('uses index as key when no rowKey', () => {
    render(<DataTable columns={columns} data={data} />);
    expect(screen.getByText('Item 1')).toBeInTheDocument();
  });
});
