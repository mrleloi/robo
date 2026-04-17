import { useState } from 'react';

import { Modal, useOverlayState } from '@heroui/react';
import { Check, X } from 'lucide-react';

import { PermissionGate } from '../auth/components/PermissionGate';
import { CompatButton as Button, CompatTextArea as TextArea } from './heroui-compat';

interface ApprovalBarProps {
  readonly selectedCount: number;
  readonly onApprove: (notes?: string) => void;
  readonly onReject: (reason: string) => void;
  readonly isLoading?: boolean;
  /** Permission required to show approve/reject buttons */
  readonly permission: string;
  /** Label for the entity type (e.g. 'funding', 'withdrawal') */
  readonly entityLabel: string;
  /** Whether to show a notes/remarks field on approve (default: false) */
  readonly showApproveNotes?: boolean;
}

export function ApprovalBar({
  selectedCount,
  onApprove,
  onReject,
  isLoading = false,
  permission,
  entityLabel,
  showApproveNotes = false,
}: ApprovalBarProps) {
  const [action, setAction] = useState<'approve' | 'reject' | null>(null);
  const [remarks, setRemarks] = useState('');

  const handleSubmit = () => {
    if (action === 'approve') {
      onApprove(remarks || undefined);
    } else if (action === 'reject') {
      if (!remarks.trim()) return;
      onReject(remarks);
    }
    setAction(null);
    setRemarks('');
  };

  const handleClose = () => {
    setAction(null);
    setRemarks('');
  };

  const state = useOverlayState({
    isOpen: !!action,
    onOpenChange: (open) => {
      if (!open) handleClose();
    },
  });

  if (selectedCount === 0) return null;

  return (
    <>
      <PermissionGate permission={permission}>
        <Button
          color="success"
          size="sm"
          startContent={<Check size={14} />}
          onPress={() => setAction('approve')}
          isDisabled={isLoading}
        >
          Approve Selected
        </Button>
        <Button
          color="danger"
          size="sm"
          startContent={<X size={14} />}
          onPress={() => setAction('reject')}
          isDisabled={isLoading}
        >
          Reject Selected
        </Button>
      </PermissionGate>

      <Modal state={state}>
        <Modal.Backdrop>
          <Modal.Container>
            <Modal.Dialog>
              <Modal.CloseTrigger />
              <Modal.Header>
                <Modal.Heading>
                  {action === 'approve'
                    ? `Approve ${selectedCount} Request(s)`
                    : `Reject ${selectedCount} Request(s)`}
                </Modal.Heading>
              </Modal.Header>
              <Modal.Body>
                <p className="text-sm text-default-600">
                  {action === 'approve'
                    ? `Are you sure you want to approve ${selectedCount} ${entityLabel} request(s)?`
                    : `Please provide a reason for rejecting ${selectedCount} ${entityLabel} request(s).`}
                </p>
                {(action === 'reject' || (action === 'approve' && showApproveNotes)) && (
                  <TextArea
                    label={action === 'reject' ? 'Reason (required)' : 'Notes (optional)'}
                    placeholder={
                      action === 'reject' ? 'Enter rejection reason...' : 'Enter remarks...'
                    }
                    value={remarks}
                    onValueChange={setRemarks}
                    minRows={3}
                  />
                )}
              </Modal.Body>
              <Modal.Footer>
                <Button variant="ghost" onPress={handleClose}>
                  Cancel
                </Button>
                <Button
                  color={action === 'approve' ? 'success' : 'danger'}
                  onPress={handleSubmit}
                  isPending={isLoading}
                  isDisabled={action === 'reject' && !remarks.trim()}
                >
                  {action === 'approve' ? 'Approve' : 'Reject'}
                </Button>
              </Modal.Footer>
            </Modal.Dialog>
          </Modal.Container>
        </Modal.Backdrop>
      </Modal>
    </>
  );
}
