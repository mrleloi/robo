import { useState } from 'react';

import { Card, CardContent, CardHeader, Chip } from '@heroui/react';
import { Pencil, Trash2 } from 'lucide-react';
import { useNavigate, useParams } from 'react-router';

import { PermissionGate } from '../../../core/auth/components/PermissionGate';
import { ConfirmationModal } from '../../../core/components/ConfirmationModal';
import { DetailField } from '../../../core/components/DetailField';
import { DetailPageShell } from '../../../core/components/DetailPageShell';
import { CompatButton as Button } from '../../../core/components/heroui-compat';
import { riskLevelColorMap } from '../../../core/constants/statusColors';
import { AllocationSection } from '../components/AllocationSection';
import { TemplateFormModal } from '../components/TemplateFormModal';
import { useDeletePortfolioTemplate, usePortfolioTemplate } from '../hooks/usePortfolioTemplates';

export default function PortfolioTemplateDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: template, isLoading } = usePortfolioTemplate(id!);
  const deleteMutation = useDeletePortfolioTemplate();

  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

  const handleDelete = () => {
    deleteMutation.mutate(id!, {
      onSuccess: () => {
        navigate('/portfolio-templates');
      },
    });
  };

  return (
    <DetailPageShell
      isLoading={isLoading}
      notFound={!template}
      title={template?.name ?? 'Portfolio Template'}
      backLabel="Portfolio Templates"
      backPath="/portfolio-templates"
      detailLabel={template ? (template.name ?? template.id) : undefined}
      notFoundMessage="The portfolio template could not be found."
      actions={
        template ? (
          <div className="flex items-center gap-2">
            <PermissionGate permission="portfolio-templates:update">
              <Button
                color="primary"
                variant="ghost"
                size="sm"
                startContent={<Pencil size={16} />}
                onPress={() => setIsEditOpen(true)}
              >
                Edit
              </Button>
            </PermissionGate>
            <PermissionGate permission="portfolio-templates:delete">
              <Button
                color="danger"
                variant="ghost"
                size="sm"
                startContent={<Trash2 size={16} />}
                onPress={() => setIsDeleteOpen(true)}
              >
                Delete
              </Button>
            </PermissionGate>
          </div>
        ) : undefined
      }
    >
      {template && (
        <>
          <Card className="mb-6">
            <CardHeader className="flex items-center justify-between">
              <h3 className="text-lg font-semibold">Template Information</h3>
              <Chip
                color={riskLevelColorMap[template.riskLevel] ?? 'default'}
                variant="soft"
                size="sm"
              >
                {template.riskLevel}
              </Chip>
            </CardHeader>
            <CardContent>
              <dl className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
                <DetailField label="Name">{template.name ?? '-'}</DetailField>
                <DetailField label="Description">{template.description ?? '-'}</DetailField>
                <DetailField label="Risk Level">{template.riskLevel}</DetailField>
                <DetailField label="Created">
                  {new Date(template.createdAt).toLocaleDateString()}
                </DetailField>
              </dl>
            </CardContent>
          </Card>

          <AllocationSection details={template.details ?? []} />

          <TemplateFormModal
            isOpen={isEditOpen}
            onClose={() => setIsEditOpen(false)}
            template={template}
          />

          <ConfirmationModal
            isOpen={isDeleteOpen}
            onClose={() => setIsDeleteOpen(false)}
            onConfirm={handleDelete}
            title="Delete Template"
            message="Are you sure you want to delete this portfolio template? This action cannot be undone."
            confirmLabel="Delete"
            variant="danger"
            isLoading={deleteMutation.isPending}
          />
        </>
      )}
    </DetailPageShell>
  );
}
