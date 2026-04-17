import { Card, CardContent, CardHeader } from '@heroui/react';

interface ProfileComparisonViewProps {
  readonly previousResponses?: Record<string, unknown>;
  readonly newResponses?: Record<string, unknown>;
  readonly questionnaireGoal?: string;
}

function ResponseCard({
  title,
  responses,
}: {
  readonly title: string;
  readonly responses?: Record<string, unknown>;
}) {
  if (!responses || Object.keys(responses).length === 0) {
    return (
      <Card>
        <CardHeader>
          <h4 className="text-sm font-semibold">{title}</h4>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-default-500">No data available</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <h4 className="text-sm font-semibold">{title}</h4>
      </CardHeader>
      <CardContent>
        <dl className="space-y-3">
          {Object.entries(responses).map(([key, value]) => (
            <div key={key}>
              <dt className="text-xs font-medium text-default-500">{key}</dt>
              <dd className="mt-0.5 text-sm text-foreground">{String(value ?? '-')}</dd>
            </div>
          ))}
        </dl>
      </CardContent>
    </Card>
  );
}

export function ProfileComparisonView({
  previousResponses,
  newResponses,
  questionnaireGoal,
}: ProfileComparisonViewProps) {
  return (
    <div>
      {questionnaireGoal && (
        <p className="text-sm text-default-500 mb-4">Questionnaire: {questionnaireGoal}</p>
      )}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <ResponseCard title="Previous Responses" responses={previousResponses} />
        <ResponseCard title="New Responses" responses={newResponses} />
      </div>
    </div>
  );
}
