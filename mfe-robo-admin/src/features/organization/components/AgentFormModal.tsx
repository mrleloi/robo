import { ListBoxItem } from '@heroui/react';

import { FormModal } from '../../../core/components/FormModal';
import {
  CompatInput as Input,
  CompatSelect as Select,
} from '../../../core/components/heroui-compat';
import { formDataToRecord } from '../../../core/utils/formDataToRecord';
import type { Branch } from '../types/organization.types';

interface AgentFormModalProps {
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly onSubmit: (data: Record<string, string>) => void;
  readonly isSubmitting?: boolean;
  readonly branches: Branch[];
}

export function AgentFormModal({
  isOpen,
  onClose,
  onSubmit,
  isSubmitting = false,
  branches,
}: AgentFormModalProps) {
  return (
    <FormModal
      isOpen={isOpen}
      onClose={onClose}
      title="Add Agent"
      onSubmit={(e) => onSubmit(formDataToRecord(e))}
      isSubmitting={isSubmitting}
      submitLabel="Create"
    >
      <div className="space-y-4">
        <Input name="name" label="Name" placeholder="Agent name" autoFocus />
        <Input name="shortName" label="Short Name" placeholder="Short name (optional)" />
        <Select name="branchId" label="Branch" placeholder="Select branch" isRequired>
          {branches.map((b) => (
            <ListBoxItem key={b.id} id={b.id}>
              {b.name}
            </ListBoxItem>
          ))}
        </Select>
        <Input name="tradeSource" label="Trade Source" placeholder="Trade source (optional)" />
      </div>
    </FormModal>
  );
}
