import type { ReactNode, SubmitEvent } from 'react';

import { Button, Modal, useOverlayState } from '@heroui/react';

interface FormModalProps {
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly title: string;
  readonly children: ReactNode;
  readonly onSubmit: (e: SubmitEvent<HTMLFormElement>) => void;
  readonly isSubmitting?: boolean;
  readonly submitLabel?: string;
  readonly size?: 'xs' | 'sm' | 'md' | 'lg' | 'full' | 'cover';
  readonly scroll?: 'inside' | 'outside';
  readonly className?: string;
}

export function FormModal({
  isOpen,
  onClose,
  title,
  children,
  onSubmit,
  isSubmitting = false,
  submitLabel = 'Save',
  size = 'md',
  scroll,
  className,
}: FormModalProps) {
  const state = useOverlayState({
    isOpen,
    onOpenChange: (open) => {
      if (!open) onClose();
    },
  });

  return (
    <Modal state={state}>
      <Modal.Backdrop>
        <Modal.Container size={size} scroll={scroll} className={className}>
          <Modal.Dialog>
            <Modal.CloseTrigger />
            <Modal.Header>
              <Modal.Heading>{title}</Modal.Heading>
            </Modal.Header>
            <form onSubmit={onSubmit} className="flex flex-col min-h-0 flex-1">
              <Modal.Body className="p-4 space-y-4 overflow-y-auto flex-1">{children}</Modal.Body>
              <Modal.Footer>
                <Button variant="ghost" onPress={onClose} isDisabled={isSubmitting}>
                  Cancel
                </Button>
                <Button variant="primary" type="submit" isPending={isSubmitting}>
                  {submitLabel}
                </Button>
              </Modal.Footer>
            </form>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </Modal>
  );
}
