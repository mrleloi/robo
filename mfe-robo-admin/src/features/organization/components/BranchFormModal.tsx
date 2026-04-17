import { ListBoxItem } from '@heroui/react';

import { FormModal } from '../../../core/components/FormModal';
import {
  CompatInput as Input,
  CompatSelect as Select,
} from '../../../core/components/heroui-compat';
import { formDataToRecord } from '../../../core/utils/formDataToRecord';
import type { Company } from '../types/organization.types';

interface BranchFormModalProps {
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly onSubmit: (data: Record<string, string>) => void;
  readonly isSubmitting?: boolean;
  readonly companies: Company[];
}

export function BranchFormModal({
  isOpen,
  onClose,
  onSubmit,
  isSubmitting = false,
  companies,
}: BranchFormModalProps) {
  return (
    <FormModal
      isOpen={isOpen}
      onClose={onClose}
      title="Add Branch"
      onSubmit={(e) => onSubmit(formDataToRecord(e))}
      isSubmitting={isSubmitting}
      submitLabel="Create"
    >
      <div className="space-y-4">
        <Input name="name" label="Name" placeholder="Branch name" isRequired autoFocus />
        <Select name="companyId" label="Company" placeholder="Select company" isRequired>
          {companies.map((c) => (
            <ListBoxItem key={c.id} id={c.id}>
              {c.name}
            </ListBoxItem>
          ))}
        </Select>
      </div>
    </FormModal>
  );
}
