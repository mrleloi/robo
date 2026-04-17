import { FormModal } from '../../../core/components/FormModal';
import { CompatInput as Input } from '../../../core/components/heroui-compat';
import { formDataToRecord } from '../../../core/utils/formDataToRecord';

interface CompanyFormModalProps {
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly onSubmit: (data: Record<string, string>) => void;
  readonly isSubmitting?: boolean;
}

export function CompanyFormModal({
  isOpen,
  onClose,
  onSubmit,
  isSubmitting = false,
}: CompanyFormModalProps) {
  return (
    <FormModal
      isOpen={isOpen}
      onClose={onClose}
      title="Add Company"
      onSubmit={(e) => onSubmit(formDataToRecord(e))}
      isSubmitting={isSubmitting}
      submitLabel="Create"
    >
      <div className="space-y-4">
        <Input name="name" label="Name" placeholder="Company name" isRequired autoFocus />
        <Input name="shortName" label="Short Name" placeholder="Short name (optional)" />
      </div>
    </FormModal>
  );
}
