import { useState, type SubmitEvent } from 'react';

import { ListBoxItem } from '@heroui/react';
import type { Key } from '@react-types/shared';

import { FormModal } from '../../../core/components/FormModal';
import {
  CompatSelect as Select,
  CompatTextArea as TextArea,
} from '../../../core/components/heroui-compat';
import { riskLevelFormOptions } from '../../../core/utils/columnRenderers';
import { useCreatePortfolioChangeRequest } from '../hooks/useUserPortfolios';
import type { UserPortfolio } from '../types/user-portfolio.types';

interface RequestChangeModalProps {
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly portfolio: UserPortfolio;
}

function RequestChangeModalInner({ isOpen, onClose, portfolio }: RequestChangeModalProps) {
  const createMutation = useCreatePortfolioChangeRequest();
  const [riskLevel, setRiskLevel] = useState<string>(portfolio.riskLevel ?? '');

  const handleSubmit = (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const reason = (formData.get('reason') as string)?.trim();

    if (!riskLevel || !reason) return;
    if (!portfolio.userId) return;

    createMutation.mutate(
      {
        targetUserId: portfolio.userId,
        portfolioId: portfolio.id,
        suggestedRiskLevel: riskLevel,
        reason,
      },
      { onSuccess: onClose },
    );
  };

  return (
    <FormModal
      isOpen={isOpen}
      onClose={onClose}
      title="Request Portfolio Change"
      onSubmit={handleSubmit}
      isSubmitting={createMutation.isPending}
      submitLabel="Submit Request"
    >
      <Select
        name="riskLevel"
        label="New Risk Level"
        placeholder="Select risk level"
        isRequired
        selectedKeys={riskLevel ? [riskLevel] : []}
        onSelectionChange={(key: Key | null) => setRiskLevel(key ? String(key) : '')}
      >
        {riskLevelFormOptions.map((opt) => (
          <ListBoxItem key={opt.value} id={opt.value}>
            {opt.label}
          </ListBoxItem>
        ))}
      </Select>
      <TextArea
        name="reason"
        label="Reason"
        placeholder="Enter reason for portfolio change"
        isRequired
        minRows={3}
      />
    </FormModal>
  );
}

export function RequestChangeModal({ isOpen, onClose, portfolio }: RequestChangeModalProps) {
  if (!isOpen) return null;
  return (
    <RequestChangeModalInner
      key={portfolio.id}
      isOpen={isOpen}
      onClose={onClose}
      portfolio={portfolio}
    />
  );
}
