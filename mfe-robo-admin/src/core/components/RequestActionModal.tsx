import { useState } from 'react';

import { Modal, useOverlayState } from '@heroui/react';

import { CompatButton as Button, CompatTextArea as TextArea } from './heroui-compat';

type ActionType = string | null;

interface RequestActionModalProps {
  readonly activeAction: ActionType;
  readonly onClose: () => void;
  readonly onSubmit: (action: string, remarks: string) => void;
  readonly isLoading?: boolean;
  /** Map of action -> { label, color, requiresText, textLabel, prompt } */
  readonly actions: Record<
    string,
    {
      label: string;
      color: 'success' | 'danger' | 'primary' | 'warning' | 'default';
      requiresText?: boolean;
      textLabel?: string;
      prompt: string;
    }
  >;
}

export function RequestActionModal({
  activeAction,
  onClose,
  onSubmit,
  isLoading = false,
  actions,
}: RequestActionModalProps) {
  const [remarks, setRemarks] = useState('');

  const config = activeAction ? actions[activeAction] : null;

  const handleClose = () => {
    setRemarks('');
    onClose();
  };

  const handleSubmit = () => {
    if (!activeAction || !config) return;
    if (config.requiresText && !remarks.trim()) return;
    onSubmit(activeAction, remarks);
    setRemarks('');
  };

  const state = useOverlayState({
    isOpen: !!activeAction,
    onOpenChange: (open) => {
      if (!open) handleClose();
    },
  });

  return (
    <Modal state={state}>
      <Modal.Backdrop>
        <Modal.Container>
          <Modal.Dialog>
            <Modal.CloseTrigger />
            <Modal.Header>
              <Modal.Heading>{config?.label ?? ''}</Modal.Heading>
            </Modal.Header>
            <Modal.Body>
              <p className="text-sm text-default-600">{config?.prompt ?? ''}</p>
              {config && (config.requiresText || config.textLabel) && (
                <TextArea
                  label={
                    config.textLabel ??
                    (config.requiresText ? 'Reason (required)' : 'Notes (optional)')
                  }
                  placeholder="Enter remarks..."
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
                color={config?.color ?? 'primary'}
                onPress={handleSubmit}
                isLoading={isLoading}
                isDisabled={config?.requiresText && !remarks.trim()}
              >
                {activeAction && config ? config.label.split(' ').pop() : ''}
              </Button>
            </Modal.Footer>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </Modal>
  );
}
