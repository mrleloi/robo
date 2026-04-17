import { useCallback, useEffect, useId, useRef, useState } from 'react';

import { useInstruments } from '../../instruments/hooks/useInstruments';
import type { Instrument } from '../../instruments/types/instrument.types';

interface InstrumentAutocompleteProps {
  readonly selectedLabel?: string | null;
  readonly onSelect: (instrument: Instrument | null) => void;
  readonly isDisabled?: boolean;
}

export function InstrumentAutocomplete({
  selectedLabel,
  onSelect,
  isDisabled = false,
}: InstrumentAutocompleteProps) {
  const inputId = useId();
  const [search, setSearch] = useState(selectedLabel ?? '');
  const [isOpen, setIsOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const [dropdownPos, setDropdownPos] = useState({ top: 0, left: 0, width: 0 });

  useEffect(() => {
    if (isOpen && inputRef.current) {
      const rect = inputRef.current.getBoundingClientRect();
      setDropdownPos({ top: rect.bottom + 4, left: rect.left, width: rect.width });
    }
  }, [isOpen, search]);

  const { data } = useInstruments({
    search: search || undefined,
    limit: 10,
  });

  const instruments = data?.data ?? [];

  const handleSelect = useCallback(
    (instrument: Instrument) => {
      onSelect(instrument);
      setSearch(instrument.name);
      setIsOpen(false);
    },
    [onSelect],
  );

  const handleBlur = useCallback(() => {
    setTimeout(() => setIsOpen(false), 200);
  }, []);

  return (
    <div>
      <label htmlFor={inputId} className="block text-xs text-default-500 mb-1">
        Instrument
      </label>
      <input
        ref={inputRef}
        id={inputId}
        type="text"
        placeholder="Search instruments..."
        value={search}
        onChange={(e) => {
          setSearch(e.target.value);
          setIsOpen(true);
          if (!e.target.value) onSelect(null);
        }}
        onFocus={() => setIsOpen(true)}
        onBlur={handleBlur}
        disabled={isDisabled}
        className="w-full rounded-lg border border-default-200 bg-default-100 px-3 py-1.5 text-sm outline-none focus:border-primary"
      />
      {isOpen && instruments.length > 0 && (
        <div
          className="fixed z-[9999] bg-white border border-default-200 rounded-lg shadow-xl max-h-48 overflow-y-auto"
          style={{ top: dropdownPos.top, left: dropdownPos.left, width: dropdownPos.width }}
        >
          {instruments.map((instrument) => (
            <button
              key={instrument.id}
              type="button"
              className="w-full px-3 py-2 text-left hover:bg-default-100 cursor-pointer"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => handleSelect(instrument)}
            >
              <div className="text-sm">{instrument.name}</div>
              {instrument.ticker && (
                <div className="text-xs text-default-400">{instrument.ticker}</div>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
