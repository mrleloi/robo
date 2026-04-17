import TriangleDown from '@/assets/icons/TriangleDown';
import TriangleUp from '@/assets/icons/TriangleUp';
import TriangleUpDown from '@/assets/icons/TriangleUpDown';

interface SortIconProps {
  field: string;
  sortConfig: { key: string; direction: 'asc' | 'desc' } | null;
}

export default function SortIcon({ field, sortConfig }: SortIconProps) {
  if (!sortConfig || sortConfig.key !== field) {
    return (
      <span className="ml-1 inline-block">
        <TriangleUpDown size={16} />
      </span>
    );
  }
  return (
    <span className="ml-1 inline-block">
      {sortConfig.direction === 'asc' ? <TriangleUp size={14} /> : <TriangleDown size={14} />}
    </span>
  );
}
