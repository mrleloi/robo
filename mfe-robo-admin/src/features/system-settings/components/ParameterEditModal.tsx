import { useState, type SubmitEvent } from 'react';

import { FormModal } from '../../../core/components/FormModal';
import {
  CompatInput as Input,
  CompatTextArea as TextArea,
} from '../../../core/components/heroui-compat';
import { useUpdateParameter } from '../hooks/useSettings';
import type { SystemParameter } from '../types/settings.types';

interface ParameterEditModalProps {
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly parameter: SystemParameter | null;
}

export function ParameterEditModal({ isOpen, onClose, parameter }: ParameterEditModalProps) {
  // Use key-based remount to reset state when parameter changes
  const key = `${isOpen}-${parameter?.id ?? 'none'}`;
  return (
    <ParameterEditModalInner key={key} isOpen={isOpen} onClose={onClose} parameter={parameter} />
  );
}

function ParameterEditModalInner({ isOpen, onClose, parameter }: ParameterEditModalProps) {
  const [value, setValue] = useState(parameter?.value ?? '');
  const [error, setError] = useState('');
  const updateParameter = useUpdateParameter();

  const handleSubmit = (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!parameter) return;
    if (!value.trim()) {
      setError('Value is required');
      return;
    }

    updateParameter.mutate(
      { id: parameter.id, data: { value: value.trim() } },
      {
        onSuccess: () => onClose(),
        onError: (err) =>
          setError(err instanceof Error ? err.message : 'Failed to update parameter'),
      },
    );
  };

  return (
    <FormModal
      isOpen={isOpen}
      onClose={onClose}
      title="Edit Parameter"
      onSubmit={handleSubmit}
      isSubmitting={updateParameter.isPending}
      submitLabel="Update"
    >
      <div className="space-y-4">
        {error && (
          <div className="p-3 bg-danger-50 border border-danger-200 rounded-md text-danger text-sm">
            {error}
          </div>
        )}

        <Input label="Key" value={parameter?.key ?? ''} isReadOnly isDisabled />

        {parameter?.description && (
          <Input label="Description" value={parameter.description} isReadOnly isDisabled />
        )}

        <Input label="Category" value={parameter?.category ?? ''} isReadOnly isDisabled />

        <TextArea
          label="Value"
          value={value}
          onValueChange={setValue}
          placeholder="Enter parameter value"
          isRequired
          minRows={2}
        />
      </div>
    </FormModal>
  );
}
