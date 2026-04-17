import { useState, type SubmitEvent } from 'react';

import { ListBoxItem } from '@heroui/react';

import { FormModal } from '../../../core/components/FormModal';
import {
  CompatInput as Input,
  CompatSelect as Select,
  CompatTextArea as TextArea,
} from '../../../core/components/heroui-compat';
import { riskLevelFormOptions } from '../../../core/utils/columnRenderers';
import {
  useCreatePortfolioTemplate,
  useUpdatePortfolioTemplate,
} from '../hooks/usePortfolioTemplates';
import type { PortfolioTemplate } from '../types/portfolio-template.types';
import { AllocationFormTable, type AllocationRow } from './AllocationFormTable';

interface TemplateFormModalProps {
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly template?: PortfolioTemplate | null;
}

function mapDetailsToAllocations(template: PortfolioTemplate | null | undefined): AllocationRow[] {
  if (!template?.details?.length) return [];
  return template.details.map((d) => ({
    lineId: d.lineId,
    instrumentId: d.instrumentId ?? null,
    name: d.instrument?.name ?? d.name ?? null,
    assetClass: d.assetClass ?? null,
    market: d.market ?? null,
    weightage: d.weightage,
  }));
}

function TemplateFormModalInner({ isOpen, onClose, template }: TemplateFormModalProps) {
  const isEditMode = !!template;
  const createMutation = useCreatePortfolioTemplate();
  const updateMutation = useUpdatePortfolioTemplate();
  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  const [allocations, setAllocations] = useState<AllocationRow[]>(() =>
    mapDetailsToAllocations(template),
  );

  const totalWeight = allocations.reduce((sum, row) => sum + (row.weightage ?? 0), 0);
  const isWeightValid = allocations.length === 0 || Math.abs(totalWeight - 100) < 0.01;

  const handleSubmit = (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!isWeightValid) return;

    const formData = new FormData(e.currentTarget);
    const name = formData.get('name') as string;
    const description = (formData.get('description') as string) || undefined;
    const riskLevel = formData.get('riskLevel') as string;

    const details = allocations.map((a) => ({
      lineId: a.lineId,
      name: a.name ?? undefined,
      instrumentId: a.instrumentId ?? undefined,
      assetClass: a.assetClass ?? undefined,
      market: a.market ?? undefined,
      weightage: a.weightage,
    }));

    if (isEditMode) {
      updateMutation.mutate(
        { id: template.id, data: { name, description, riskLevel, details } },
        { onSuccess: onClose },
      );
    } else {
      createMutation.mutate({ name, description, riskLevel, details }, { onSuccess: onClose });
    }
  };

  return (
    <FormModal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditMode ? 'Edit Portfolio Template' : 'Add Portfolio Template'}
      onSubmit={handleSubmit}
      isSubmitting={isSubmitting}
      submitLabel={isEditMode ? 'Save Changes' : 'Create'}
      size="full"
      scroll="inside"
      className="max-w-4xl max-h-[85vh]"
    >
      <Input
        name="name"
        label="Name"
        placeholder="Enter template name"
        isRequired
        autoFocus
        defaultValue={template?.name ?? ''}
      />
      <TextArea
        name="description"
        label="Description"
        placeholder="Enter template description"
        defaultValue={template?.description ?? ''}
      />
      <Select
        name="riskLevel"
        label="Risk Level"
        placeholder="Select risk level"
        isRequired
        defaultSelectedKeys={template?.riskLevel ? [template.riskLevel] : []}
      >
        {riskLevelFormOptions.map((opt) => (
          <ListBoxItem key={opt.value} id={opt.value}>
            {opt.label}
          </ListBoxItem>
        ))}
      </Select>

      <hr className="my-2 border-default-200" />

      <AllocationFormTable allocations={allocations} onChange={setAllocations} />
    </FormModal>
  );
}

export function TemplateFormModal({ isOpen, onClose, template }: TemplateFormModalProps) {
  // Key-based reset: re-mount inner component when modal opens or template changes
  if (!isOpen) return null;
  return (
    <TemplateFormModalInner
      key={template?.id ?? 'create'}
      isOpen={isOpen}
      onClose={onClose}
      template={template}
    />
  );
}
