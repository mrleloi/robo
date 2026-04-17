import { useState } from 'react';

import { Modal, useOverlayState } from '@heroui/react';
import { Download } from 'lucide-react';

import {
  CompatButton as Button,
  CompatInput as Input,
} from '../../../core/components/heroui-compat';

interface ExportReportModalProps {
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly onExport: (params: { fromDate: string; toDate: string }) => void;
  readonly isExporting?: boolean;
}

export function ExportReportModal({
  isOpen,
  onClose,
  onExport,
  isExporting = false,
}: ExportReportModalProps) {
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  const handleExport = () => {
    onExport({ fromDate, toDate });
  };

  const handleClose = () => {
    setFromDate('');
    setToDate('');
    onClose();
  };

  const state = useOverlayState({
    isOpen,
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
              <Modal.Heading>Export Withdrawal Report</Modal.Heading>
            </Modal.Header>
            <Modal.Body>
              <p className="text-sm text-default-600 mb-4">
                Export withdrawal requests as CSV. Optionally filter by date range.
              </p>
              <div className="grid grid-cols-2 gap-4">
                <Input type="date" label="From Date" value={fromDate} onValueChange={setFromDate} />
                <Input type="date" label="To Date" value={toDate} onValueChange={setToDate} />
              </div>
            </Modal.Body>
            <Modal.Footer>
              <Button variant="ghost" onPress={handleClose}>
                Cancel
              </Button>
              <Button
                color="primary"
                startContent={<Download size={16} />}
                onPress={handleExport}
                isPending={isExporting}
              >
                Export CSV
              </Button>
            </Modal.Footer>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </Modal>
  );
}
