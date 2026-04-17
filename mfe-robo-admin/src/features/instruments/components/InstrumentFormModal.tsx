import { ListBoxItem } from '@heroui/react';

import { FormModal } from '../../../core/components/FormModal';
import {
  CompatInput as Input,
  CompatSelect as Select,
} from '../../../core/components/heroui-compat';
import { formDataToRecord } from '../../../core/utils/formDataToRecord';

interface InstrumentFormModalProps {
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly onSubmit: (data: Record<string, string>) => void;
  readonly isSubmitting?: boolean;
}

const assetClassOptions = [
  { label: 'Equity', value: 'EQUITY' },
  { label: 'Bond', value: 'BOND' },
  { label: 'REIT', value: 'REIT' },
  { label: 'Commodity', value: 'COMMODITY' },
  { label: 'Cash', value: 'CASH' },
  { label: 'Alternative', value: 'ALTERNATIVE' },
];

const productTypeOptions = [
  { label: 'ETF', value: 'ETF' },
  { label: 'Mutual Fund', value: 'MUTUAL_FUND' },
  { label: 'Stock', value: 'STOCK' },
  { label: 'Bond', value: 'BOND' },
  { label: 'Option', value: 'OPTION' },
  { label: 'Future', value: 'FUTURE' },
];

export function InstrumentFormModal({
  isOpen,
  onClose,
  onSubmit,
  isSubmitting = false,
}: InstrumentFormModalProps) {
  return (
    <FormModal
      isOpen={isOpen}
      onClose={onClose}
      title="Add Instrument"
      onSubmit={(e) => onSubmit(formDataToRecord(e))}
      isSubmitting={isSubmitting}
      submitLabel="Create"
      size="lg"
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Input name="name" label="Name" placeholder="Instrument name" isRequired autoFocus />
        <Input name="shortName" label="Short Name" placeholder="Short name" isRequired />
        <Input name="ticker" label="Ticker" placeholder="e.g. SPY" />
        <Input name="isin" label="ISIN" placeholder="e.g. US78462F1030" />
        <Input name="currency" label="Currency" placeholder="e.g. USD" />
        <Select name="assetClass" label="Asset Class" placeholder="Select asset class">
          {assetClassOptions.map((opt) => (
            <ListBoxItem key={opt.value} id={opt.value}>
              {opt.label}
            </ListBoxItem>
          ))}
        </Select>
        <Select name="productType" label="Product Type" placeholder="Select product type">
          {productTypeOptions.map((opt) => (
            <ListBoxItem key={opt.value} id={opt.value}>
              {opt.label}
            </ListBoxItem>
          ))}
        </Select>
        <Input name="sector" label="Sector" placeholder="e.g. Technology" />
      </div>
    </FormModal>
  );
}
