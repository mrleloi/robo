import { ListBoxItem } from '@heroui/react';

import { FormModal } from '../../../core/components/FormModal';
import {
  CompatInput as Input,
  CompatSelect as Select,
} from '../../../core/components/heroui-compat';
import { formDataToRecord } from '../../../core/utils/formDataToRecord';
import type { Agent } from '../types/organization.types';

interface TrCodeFormModalProps {
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly onSubmit: (data: Record<string, string>) => void;
  readonly isSubmitting?: boolean;
  readonly agents: Agent[];
}

export function TrCodeFormModal({
  isOpen,
  onClose,
  onSubmit,
  isSubmitting = false,
  agents,
}: TrCodeFormModalProps) {
  return (
    <FormModal
      isOpen={isOpen}
      onClose={onClose}
      title="Add TR Code"
      onSubmit={(e) => onSubmit(formDataToRecord(e))}
      isSubmitting={isSubmitting}
      submitLabel="Create"
    >
      <div className="space-y-4">
        <Input name="code" label="Code" placeholder="TR code" isRequired autoFocus />
        <Select name="agentId" label="Agent" placeholder="Select agent" isRequired>
          {agents.map((a) => (
            <ListBoxItem key={a.id} id={a.id}>
              {a.name ?? a.id}
            </ListBoxItem>
          ))}
        </Select>
      </div>
    </FormModal>
  );
}
