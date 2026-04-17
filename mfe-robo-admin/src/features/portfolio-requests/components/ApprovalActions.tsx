import { useState } from 'react';

import { Modal, useOverlayState } from '@heroui/react';
import { Check, Shield, X } from 'lucide-react';

import { PermissionGate } from '../../../core/auth/components/PermissionGate';
import { CompatButton as Button, CompatTextArea } from '../../../core/components/heroui-compat';
import type { PortfolioRequestStatus } from '../types/portfolio-request.types';

type ActionType = 'approve' | 'reject' | 'confirm' | null;

type ButtonVariant =
  | 'primary'
  | 'danger'
  | 'secondary'
  | 'ghost'
  | 'outline'
  | 'tertiary'
  | 'danger-soft';

interface ApprovalActionsProps {
  readonly status: PortfolioRequestStatus;
  readonly onApprove: (notes?: string) => void;
  readonly onReject: (reason: string) => void;
  readonly onConfirm: () => void;
  readonly isLoading?: boolean;
}

const actionConfig: Record<
  NonNullable<ActionType>,
  { title: string; variant: ButtonVariant; requiresReason: boolean }
> = {
  approve: { title: 'Approve Request', variant: 'primary', requiresReason: false },
  reject: { title: 'Reject Request', variant: 'danger', requiresReason: true },
  confirm: { title: 'Confirm Request', variant: 'primary', requiresReason: false },
};

export function ApprovalActions({
  status,
  onApprove,
  onReject,
  onConfirm,
  isLoading = false,
}: ApprovalActionsProps) {
  const [activeAction, setActiveAction] = useState<ActionType>(null);
  const [remarks, setRemarks] = useState('');

  const handleSubmit = () => {
    switch (activeAction) {
      case 'approve':
        onApprove(remarks || undefined);
        break;
      case 'reject':
        if (!remarks.trim()) return;
        onReject(remarks);
        break;
      case 'confirm':
        onConfirm();
        break;
    }
    setActiveAction(null);
    setRemarks('');
  };

  const handleClose = () => {
    setActiveAction(null);
    setRemarks('');
  };

  const config = activeAction ? actionConfig[activeAction] : null;

  const state = useOverlayState({
    isOpen: !!activeAction,
    onOpenChange: (open) => {
      if (!open) handleClose();
    },
  });

  return (
    <>
      <div className="flex items-center gap-2 flex-wrap">
        {status === 'pending_approval' && (
          <PermissionGate permission="portfolio-requests:approve">
            <Button
              variant="ghost"
              startContent={<Check size={16} />}
              onPress={() => setActiveAction('approve')}
              isDisabled={isLoading}
            >
              Approve
            </Button>
            <Button
              variant="ghost"
              startContent={<X size={16} />}
              onPress={() => setActiveAction('reject')}
              isDisabled={isLoading}
            >
              Reject
            </Button>
          </PermissionGate>
        )}

        {status === 'approved' && (
          <PermissionGate permission="portfolio-requests:confirm">
            <Button
              variant="ghost"
              startContent={<Shield size={16} />}
              onPress={() => setActiveAction('confirm')}
              isDisabled={isLoading}
            >
              Confirm
            </Button>
          </PermissionGate>
        )}
      </div>

      <Modal state={state}>
        <Modal.Backdrop>
          <Modal.Container>
            <Modal.Dialog>
              <Modal.CloseTrigger />
              <Modal.Header>
                <Modal.Heading>{config?.title}</Modal.Heading>
              </Modal.Header>
              <Modal.Body>
                <p className="text-sm text-default-600">
                  {config?.requiresReason
                    ? 'Please provide a reason for rejection.'
                    : 'Are you sure you want to proceed with this action?'}
                </p>
                <CompatTextArea
                  label={config?.requiresReason ? 'Reason (required)' : 'Remarks (optional)'}
                  placeholder="Enter remarks..."
                  value={remarks}
                  onValueChange={setRemarks}
                  minRows={3}
                />
              </Modal.Body>
              <Modal.Footer>
                <Button variant="ghost" onPress={handleClose}>
                  Cancel
                </Button>
                <Button
                  variant={config?.variant ?? 'primary'}
                  onPress={handleSubmit}
                  isPending={isLoading}
                  isDisabled={config?.requiresReason && !remarks.trim()}
                >
                  {config?.title}
                </Button>
              </Modal.Footer>
            </Modal.Dialog>
          </Modal.Container>
        </Modal.Backdrop>
      </Modal>
    </>
  );
}
