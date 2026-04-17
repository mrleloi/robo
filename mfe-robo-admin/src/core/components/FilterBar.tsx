import type { ReactNode } from 'react';

import { Button, ListBoxItem } from '@heroui/react';
import type { Key } from '@react-types/shared';

import { CompatInput, CompatSelect } from './heroui-compat';

interface FilterOption {
  readonly label: string;
  readonly value: string;
}

interface FilterConfig {
  readonly key: string;
  readonly label: string;
  readonly type: 'search' | 'select';
  readonly placeholder?: string;
  readonly options?: FilterOption[];
}

interface FilterBarProps {
  readonly filters: FilterConfig[];
  readonly values: Record<string, string>;
  readonly onChange: (newValues: Record<string, string>) => void;
  readonly onReset?: () => void;
  readonly actions?: ReactNode;
}

export function FilterBar({ filters, values, onChange, onReset, actions }: FilterBarProps) {
  const handleChange = (key: string, value: string) => {
    onChange({ ...values, [key]: value });
  };

  return (
    <div className="flex flex-wrap items-end gap-3 mb-4">
      {filters.map((filter) => {
        if (filter.type === 'search') {
          return (
            <CompatInput
              key={filter.key}
              placeholder={filter.placeholder ?? 'Search...'}
              value={values[filter.key] ?? ''}
              onValueChange={(v: string) => handleChange(filter.key, v)}
              className="w-64"
            />
          );
        }
        if (filter.type === 'select') {
          return (
            <CompatSelect
              key={filter.key}
              label={filter.label}
              selectedKeys={values[filter.key] ? [values[filter.key]] : []}
              onSelectionChange={(key: Key | null) => {
                const selected = key != null ? String(key) : '';
                handleChange(filter.key, selected);
              }}
              className="w-48"
            >
              {(filter.options ?? []).map((opt) => (
                <ListBoxItem key={opt.value} id={opt.value}>
                  {opt.label}
                </ListBoxItem>
              ))}
            </CompatSelect>
          );
        }
        return null;
      })}
      {onReset && (
        <Button size="sm" variant="ghost" onPress={onReset}>
          Reset
        </Button>
      )}
      {actions && <div className="ml-auto flex items-center gap-2">{actions}</div>}
    </div>
  );
}
