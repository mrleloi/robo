import { Chip } from '@heroui/react';
import { ClipboardList } from 'lucide-react';
import { useParams } from 'react-router';

import { DataTable, type Column } from '../../../core/components/DataTable';
import { EmptyState } from '../../../core/components/EmptyState';
import { PageHeader } from '../../../core/components/PageHeader';
import { useQuestionnaireSubmissions } from '../hooks/useQuestionnaires';
import type { QuestionnaireSubmission } from '../types/questionnaire.types';

const columns: Column<QuestionnaireSubmission>[] = [
  {
    key: 'userId',
    label: 'Client',
  },
  {
    key: 'answerDate',
    label: 'Submitted',
    render: (value) => (value ? new Date(value as string).toLocaleDateString() : '-'),
  },
  {
    key: 'riskProfile',
    label: 'Risk Profile',
    render: (value) => {
      const profile = value as QuestionnaireSubmission['riskProfile'];
      if (!profile) return '-';
      return (
        <Chip variant="soft" size="sm" color="accent">
          {profile.name} ({profile.score})
        </Chip>
      );
    },
  },
  {
    key: 'answers',
    label: 'Answers',
    render: (value) => {
      const answers = value as QuestionnaireSubmission['answers'];
      return String(answers?.length ?? 0);
    },
  },
];

export default function ClientSubmissionsPage() {
  const { id } = useParams();
  const { data: submissions, isLoading } = useQuestionnaireSubmissions(id!);

  return (
    <div>
      <PageHeader
        title="Submissions"
        breadcrumbs={[
          { label: 'Questionnaires', path: '/questionnaires' },
          { label: id ?? 'Questionnaire', path: `/questionnaires/${id}` },
          { label: 'Submissions' },
        ]}
        description={`Client submissions for ${id}`}
      />

      <DataTable<QuestionnaireSubmission>
        columns={columns}
        data={submissions ?? []}
        isLoading={isLoading}
        rowKey="id"
        emptyState={
          <EmptyState
            icon={<ClipboardList />}
            title="No submissions found"
            description="Client submissions will appear here."
          />
        }
      />
    </div>
  );
}
