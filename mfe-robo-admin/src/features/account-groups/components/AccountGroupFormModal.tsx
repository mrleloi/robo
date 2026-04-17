import type { SubmitEvent } from 'react';

import { FormModal } from '../../../core/components/FormModal';
import {
  CompatInput as Input,
  CompatTextArea as TextArea,
} from '../../../core/components/heroui-compat';
import type { AccountGroup } from '../types/account-group.types';

interface AccountGroupFormModalProps {
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly onSubmit: (data: { name: string; description?: string }) => void;
  readonly isSubmitting?: boolean;
  readonly initialData?: AccountGroup | null;
}

export function AccountGroupFormModal({
  isOpen,
  onClose,
  onSubmit,
  isSubmitting = false,
  initialData,
}: AccountGroupFormModalProps) {
  const handleSubmit = (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const name = formData.get('name') as string;
    const description = (formData.get('description') as string) || undefined;
    onSubmit({ name, description });
  };

  return (
    <FormModal
      isOpen={isOpen}
      onClose={onClose}
      title={initialData ? 'Edit Account Group' : 'Add Account Group'}
      onSubmit={handleSubmit}
      isSubmitting={isSubmitting}
      submitLabel={initialData ? 'Update' : 'Create'}
    >
      <Input
        name="name"
        label="Name"
        placeholder="Enter group name"
        defaultValue={initialData?.name ?? ''}
        isRequired
        autoFocus
      />
      <TextArea
        name="description"
        label="Description"
        placeholder="Enter group description"
        defaultValue={initialData?.description ?? ''}
      />
    </FormModal>
  );
}
