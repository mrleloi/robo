import { Trash2 } from 'lucide-react';

import {
  CompatButton as Button,
  CompatInput as Input,
} from '../../../core/components/heroui-compat';
import type { Instrument } from '../../instruments/types/instrument.types';
import { InstrumentAutocomplete } from './InstrumentAutocomplete';

export interface AllocationRow {
  lineId: number;
  instrumentId: string | null;
  name: string | null;
  assetClass: string | null;
  market: string | null;
  weightage: number;
}

interface AllocationFormTableProps {
  readonly allocations: AllocationRow[];
  readonly onChange: (allocations: AllocationRow[]) => void;
}

export function AllocationFormTable({ allocations, onChange }: AllocationFormTableProps) {
  const totalWeight = allocations.reduce((sum, row) => sum + (row.weightage ?? 0), 0);
  const isValidTotal = allocations.length === 0 || Math.abs(totalWeight - 100) < 0.01;

  const handleAddRow = () => {
    const nextLineId =
      allocations.length > 0 ? Math.max(...allocations.map((a) => a.lineId)) + 1 : 1;
    onChange([
      ...allocations,
      {
        lineId: nextLineId,
        instrumentId: null,
        name: null,
        assetClass: null,
        market: null,
        weightage: 0,
      },
    ]);
  };

  const handleRemoveRow = (lineId: number) => {
    onChange(allocations.filter((a) => a.lineId !== lineId));
  };

  const handleInstrumentSelect = (lineId: number, instrument: Instrument | null) => {
    onChange(
      allocations.map((a) =>
        a.lineId === lineId
          ? {
              ...a,
              instrumentId: instrument?.id ?? null,
              name: instrument?.name ?? null,
              assetClass: instrument?.assetClass ?? null,
              market: instrument?.market ?? null,
            }
          : a,
      ),
    );
  };

  const handleWeightChange = (lineId: number, value: string) => {
    const weight = parseFloat(value) || 0;
    onChange(allocations.map((a) => (a.lineId === lineId ? { ...a, weightage: weight } : a)));
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-medium text-default-700">Instrument Allocations</h4>
        <Button size="sm" variant="ghost" onPress={handleAddRow}>
          + Add Row
        </Button>
      </div>

      {allocations.length === 0 ? (
        <p className="text-sm text-default-400 py-4 text-center">
          No allocations yet. Click &ldquo;Add Row&rdquo; to start.
        </p>
      ) : (
        <div className="space-y-2">
          {allocations.map((row) => (
            <div key={row.lineId} className="flex items-end gap-2 p-3 bg-default-50 rounded-lg">
              <div className="flex-1">
                <InstrumentAutocomplete
                  selectedLabel={row.name}
                  onSelect={(instrument) => handleInstrumentSelect(row.lineId, instrument)}
                />
              </div>
              <Input label="Asset Class" value={row.assetClass ?? ''} isReadOnly className="w-28" />
              <Input label="Market" value={row.market ?? ''} isReadOnly className="w-28" />
              <div className="w-24">
                <label
                  htmlFor={`weight-${row.lineId}`}
                  className="block text-xs text-default-500 mb-1"
                >
                  Weight (%)
                </label>
                <input
                  id={`weight-${row.lineId}`}
                  type="number"
                  min={0}
                  max={100}
                  step={0.01}
                  value={row.weightage}
                  onChange={(e) => handleWeightChange(row.lineId, e.target.value)}
                  className="w-full rounded-lg border border-default-200 bg-default-100 px-2 py-1.5 text-sm outline-none focus:border-primary"
                />
              </div>
              <Button
                size="sm"
                variant="ghost"
                color="danger"
                onPress={() => handleRemoveRow(row.lineId)}
              >
                <Trash2 size={14} />
              </Button>
            </div>
          ))}
        </div>
      )}

      {allocations.length > 0 && (
        <div className="flex justify-end pt-2 border-t border-default-200">
          <span className={`text-sm font-medium ${isValidTotal ? 'text-success' : 'text-danger'}`}>
            Total: {totalWeight.toFixed(2)}%{' '}
            {!isValidTotal && <span className="text-xs">(must equal 100%)</span>}
          </span>
        </div>
      )}
    </div>
  );
}
