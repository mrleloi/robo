import { useRef, useState, type SubmitEvent } from 'react';

import { ListBoxItem } from '@heroui/react';

import { FormModal } from '../../../core/components/FormModal';
import { CompatSelect as Select } from '../../../core/components/heroui-compat';
import { useBulkImportUsers } from '../hooks/useUsers';

interface BulkImportUsersModalProps {
  readonly isOpen: boolean;
  readonly onClose: () => void;
}

export function BulkImportUsersModal({ isOpen, onClose }: BulkImportUsersModalProps) {
  const [file, setFile] = useState<File | null>(null);
  const [mode, setMode] = useState<'create' | 'upsert'>('create');
  const [result, setResult] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const importMutation = useBulkImportUsers();

  const handleSubmit = (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!file) return;

    importMutation.mutate(
      { file, mode },
      {
        onSuccess: (data) => {
          const errorDetails =
            data.errors.length > 0
              ? ' | Errors: ' +
                data.errors.map((err) => 'Row ' + err.row + ': ' + err.message).join(', ')
              : '';
          setResult(
            'Import complete: ' +
              data.created +
              ' created, ' +
              data.updated +
              ' updated, ' +
              data.failed +
              ' failed' +
              errorDetails,
          );
          setFile(null);
          if (fileInputRef.current) fileInputRef.current.value = '';
        },
        onError: (err) => {
          setResult(`Import failed: ${err instanceof Error ? err.message : 'Unknown error'}`);
        },
      },
    );
  };

  const handleClose = () => {
    setFile(null);
    setResult(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
    onClose();
  };

  return (
    <FormModal
      isOpen={isOpen}
      onClose={handleClose}
      title="Import Users"
      onSubmit={handleSubmit}
      isSubmitting={importMutation.isPending}
      submitLabel="Import"
    >
      <div className="space-y-4">
        {result && (
          <div
            className={`p-3 rounded-md text-sm ${
              result.includes('failed') || result.includes('Failed')
                ? 'bg-danger-50 border border-danger-200 text-danger'
                : 'bg-success-50 border border-success-200 text-success'
            }`}
          >
            {result}
          </div>
        )}

        <div>
          <label htmlFor="bulk-import-file" className="block text-sm font-medium mb-2">
            File (CSV or JSON)
          </label>
          <input
            id="bulk-import-file"
            ref={fileInputRef}
            type="file"
            accept=".csv,.json"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            className="w-full text-sm file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-medium file:bg-primary/10 file:text-primary hover:file:bg-primary/20"
          />
        </div>

        <Select
          label="Import Mode"
          selectedKeys={[mode]}
          onSelectionChange={(key) => {
            if (key) setMode(key as 'create' | 'upsert');
          }}
        >
          <ListBoxItem key="create" id="create">
            Create only (skip existing)
          </ListBoxItem>
          <ListBoxItem key="upsert" id="upsert">
            Create and update existing
          </ListBoxItem>
        </Select>
      </div>
    </FormModal>
  );
}
