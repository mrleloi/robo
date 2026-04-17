import { useRef, type SubmitEvent } from 'react';

import { Button, Modal, useOverlayState } from '@heroui/react';
import { Upload } from 'lucide-react';

interface ImportInstrumentsModalProps {
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly onImport: (file: File) => void;
  readonly isImporting?: boolean;
}

export function ImportInstrumentsModal({
  isOpen,
  onClose,
  onImport,
  isImporting = false,
}: ImportInstrumentsModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSubmit = (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    const file = fileInputRef.current?.files?.[0];
    if (file) {
      onImport(file);
    }
  };

  const state = useOverlayState({
    isOpen,
    onOpenChange: (open) => {
      if (!open) onClose();
    },
  });

  return (
    <Modal state={state}>
      <Modal.Backdrop>
        <Modal.Container>
          <Modal.Dialog>
            <Modal.CloseTrigger />
            <Modal.Header>
              <Modal.Heading>Import Instruments</Modal.Heading>
            </Modal.Header>
            <form onSubmit={handleSubmit}>
              <Modal.Body>
                <p className="text-sm text-default-500 mb-4">
                  Upload a CSV file to import instruments. The file should contain columns for name,
                  shortName, ticker, currency, assetClass, and other instrument fields.
                </p>
                <div className="flex flex-col items-center justify-center rounded-lg border-2 border-dashed border-default-300 p-8">
                  <Upload className="mb-2 text-default-400" size={32} />
                  <p className="text-sm text-default-500 mb-3">Select a CSV file to upload</p>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".csv"
                    className="text-sm text-default-500"
                  />
                </div>
              </Modal.Body>
              <Modal.Footer>
                <Button variant="ghost" onPress={onClose} isDisabled={isImporting}>
                  Cancel
                </Button>
                <Button variant="primary" type="submit" isPending={isImporting}>
                  Import
                </Button>
              </Modal.Footer>
            </form>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </Modal>
  );
}
