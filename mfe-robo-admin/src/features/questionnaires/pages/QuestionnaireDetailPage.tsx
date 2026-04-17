import { Card, CardContent, CardHeader } from '@heroui/react';
import { List } from 'lucide-react';
import { useNavigate, useParams } from 'react-router';

import { CompatButton as Button } from '../../../core/components/heroui-compat';
import { LoadingState } from '../../../core/components/LoadingState';
import { PageHeader } from '../../../core/components/PageHeader';
import { QuestionCard } from '../components/QuestionCard';
import { useQuestionnaireQuestions } from '../hooks/useQuestionnaires';

export default function QuestionnaireDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: questions, isLoading } = useQuestionnaireQuestions(id!);

  if (isLoading) {
    return (
      <div>
        <PageHeader
          title="Questionnaire"
          breadcrumbs={[
            { label: 'Questionnaires', path: '/questionnaires' },
            { label: 'Loading...' },
          ]}
        />
        <LoadingState type="detail" />
      </div>
    );
  }

  const sortedQuestions = [...(questions ?? [])].sort((a, b) => a.sequence - b.sequence);

  return (
    <div>
      <PageHeader
        title={id ?? 'Questionnaire'}
        breadcrumbs={[
          { label: 'Questionnaires', path: '/questionnaires' },
          { label: id ?? 'Detail' },
        ]}
        actions={
          <Button
            variant="ghost"
            startContent={<List size={16} />}
            onPress={() => navigate(`/questionnaires/${id}/submissions`)}
          >
            View Submissions
          </Button>
        }
      />

      <Card className="mb-6">
        <CardHeader>
          <h3 className="text-lg font-semibold">Questionnaire Information</h3>
        </CardHeader>
        <CardContent>
          <dl className="grid grid-cols-1 md:grid-cols-3 gap-x-6 gap-y-4">
            <div>
              <dt className="text-sm font-medium text-default-500">Name</dt>
              <dd className="mt-1 text-sm text-foreground">{id}</dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-default-500">Total Questions</dt>
              <dd className="mt-1 text-sm text-foreground">{questions?.length ?? 0}</dd>
            </div>
          </dl>
        </CardContent>
      </Card>

      <h3 className="text-lg font-semibold mb-4">Questions</h3>
      {sortedQuestions.length === 0 ? (
        <p className="text-default-500">No questions found for this questionnaire.</p>
      ) : (
        sortedQuestions.map((question, index) => (
          <QuestionCard key={question.id} question={question} index={index} />
        ))
      )}
    </div>
  );
}
