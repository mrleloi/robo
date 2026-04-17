import { useState, type ChangeEvent } from 'react';

import { Card, CardContent, CardHeader, ListBoxItem } from '@heroui/react';
import { FileUp, Upload } from 'lucide-react';
import { useNavigate } from 'react-router';

import {
  CompatButton as Button,
  CompatSelect as Select,
} from '../../../core/components/heroui-compat';
import { PageHeader } from '../../../core/components/PageHeader';
import { useCreateImportBatch } from '../hooks/useImport';
import { importTypeOptions, type ImportType } from '../types/import.types';

export default function NewImportPage() {
  const navigate = useNavigate();
  const [selectedType, setSelectedType] = useState<ImportType | ''>('');
  const [file, setFile] = useState<File | null>(null);
  const createMutation = useCreateImportBatch();

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0] ?? null;
    setFile(selected);
  };

  const handleExecute = () => {
    if (!selectedType || !file) return;
    createMutation.mutate(
      { type: selectedType, file },
      {
        onSuccess: (batch) => {
          navigate(`/import/${batch.id}`);
        },
      },
    );
  };

  const canExecute = !!selectedType && !!file && !createMutation.isPending;

  return (
    <div>
      <PageHeader
        title="New Import"
        breadcrumbs={[{ label: 'Import', path: '/import' }, { label: 'New Import' }]}
      />

      <Card className="max-w-2xl">
        <CardHeader>
          <h3 className="text-lg font-semibold">Import Data</h3>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Step 1: Select type */}
          <div>
            <p className="text-sm font-medium text-default-500 mb-2">Step 1: Select import type</p>
            <Select
              label="Import Type"
              placeholder="Select type..."
              selectedKeys={selectedType ? [selectedType] : []}
              onSelectionChange={(key) => {
                setSelectedType((key as ImportType) ?? '');
              }}
              className="max-w-sm"
            >
              {importTypeOptions.map((opt) => (
                <ListBoxItem key={opt.value} id={opt.value}>
                  {opt.label}
                </ListBoxItem>
              ))}
            </Select>
          </div>

          {/* Step 2: Upload file */}
          <div>
            <p className="text-sm font-medium text-default-500 mb-2">Step 2: Upload CSV file</p>
            <label className="flex items-center gap-3 cursor-pointer border-2 border-dashed border-default-300 rounded-lg p-4 hover:border-primary transition-colors">
              <Upload size={20} className="text-default-400" />
              <span className="text-sm text-default-500">
                {file ? file.name : 'Click to select a CSV file'}
              </span>
              <input
                type="file"
                accept=".csv,.xlsx,.xls"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>
          </div>

          {/* Step 3: Preview */}
          {selectedType && file && (
            <div>
              <p className="text-sm font-medium text-default-500 mb-2">Step 3: Review</p>
              <div className="bg-default-50 rounded-lg p-4 space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-default-500">Import Type</span>
                  <span className="font-medium">{selectedType}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-default-500">File</span>
                  <span className="font-medium">{file.name}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-default-500">Size</span>
                  <span className="font-medium">{(file.size / 1024).toFixed(1)} KB</span>
                </div>
              </div>
            </div>
          )}

          {/* Execute */}
          <div className="flex gap-3 pt-2">
            <Button variant="ghost" onPress={() => navigate('/import')}>
              Cancel
            </Button>
            <Button
              color="primary"
              startContent={<FileUp size={16} />}
              onPress={handleExecute}
              isDisabled={!canExecute}
              isLoading={createMutation.isPending}
            >
              Execute Import
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
