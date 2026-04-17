import { useState } from 'react';

import { ROUTES } from '@/constants/routes';
import { useAuthStore } from '@/store/useAuthStore';
import { useClientStore } from '@/store/useClientStore';
import { formatOptionValue } from '@/utils/formatOption';
import { Alert, Button, Card } from '@heroui/react';
import { AxiosError } from 'axios';
import { useNavigate } from 'react-router';

import { QUESTIONNAIRE_GOALS, type Question } from '@/types/riskProfile';

import { RadioQuestion } from '@/components/common/forms';
import { ErrorModal } from '@/components/features/goal/ErrorModal';

import { useMyPortfolios } from '@/hooks/profiles/usePortfolioQueries';
import { useQuestions, useSubmitQuestionnaire } from '@/hooks/profiles/useRiskProfileQueries';
import { useTrRiskProfileRequest } from '@/hooks/tr/useTrRiskProfileRequest';

const TR_ROLE = 'trading-representative';

const RISK_LABEL: Record<string, string> = {
  low: 'Conservative',
  medium: 'Moderate',
  high: 'Aggressive',
};

export default function CreateProfilePage() {
  const navigate = useNavigate();

  const questionGoal = QUESTIONNAIRE_GOALS.RISK_PROFILE;
  const user = useAuthStore((s) => s.user);
  const selectedClient = useClientStore((s) => s.selectedClient);
  const isTr = user?.role === TR_ROLE;

  const { data: portfoliosData } = useMyPortfolios();
  const { data: questionsData, isLoading } = useQuestions(questionGoal);
  const submitQuestionnaireMutation = useSubmitQuestionnaire();
  const trRiskProfileMutation = useTrRiskProfileRequest();

  const questions = questionsData || [];
  const canCreateMore = isTr || (portfoliosData?.data?.length ?? 0) === 0;

  const [currentAnswers, setCurrentAnswers] = useState<Map<string, string>>(new Map());
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [trSuccess, setTrSuccess] = useState<{ riskLevel: string } | null>(null);

  const setAnswer = (questionId: string, optionId: string) => {
    setCurrentAnswers((prev) => {
      const newMap = new Map(prev);
      newMap.set(questionId, optionId);
      return newMap;
    });
  };

  const getAnswer = (questionId: string) => {
    return currentAnswers.get(questionId);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    const missingAnswers = questions.filter((q) => !getAnswer(q.id));

    if (missingAnswers.length > 0) {
      setSubmitError(
        `Please answer all questions. Missing: ${missingAnswers.map((q) => `Q${q.questionNum || q.sequence}`).join(', ')}`,
      );
      return;
    }

    try {
      const answersArray = Array.from(currentAnswers.entries()).map(([questionId, answer]) => ({
        questionId,
        answer,
      }));

      if (isTr && selectedClient) {
        const result = await trRiskProfileMutation.mutateAsync({
          targetUserId: selectedClient.userId,
          answers: answersArray,
        });
        setTrSuccess({ riskLevel: result.suggestedRiskLevel });
        return;
      }

      const submissionResult = await submitQuestionnaireMutation.mutateAsync({
        questionGoal,
        answers: answersArray,
      });

      navigate(ROUTES.OBJECTIVE.CONFIRM_RISK, { state: { result: submissionResult } });
    } catch (err) {
      setSubmitError(
        err instanceof AxiosError ? err?.response?.data?.message : 'Failed to submit questionnaire',
      );
    }
  };

  const pct = questions.length > 0 ? Math.round((currentAnswers.size / questions.length) * 100) : 0;

  const isSubmitting = submitQuestionnaireMutation.isPending || trRiskProfileMutation.isPending;
  let submitButtonLabel = 'Submit Portfolio Strategy';
  if (isSubmitting) submitButtonLabel = 'Submitting...';
  else if (isTr) submitButtonLabel = 'Submit Risk Profile Request';

  const renderQuestion = (question: Question) => (
    <Card key={question.id}>
      <Card.Content className="p-6">
        <div className="mb-4">
          <h3 className="font-semibold mb-2">
            Question {question.questionNum || question.sequence}
            <span className="text-danger ml-1">*</span>
          </h3>
          <p className="text-foreground/70">{question.questionDetail}</p>
          {question.description && (
            <Alert status="warning" className="mt-2">
              <Alert.Content>
                <Alert.Description>{question.description}</Alert.Description>
              </Alert.Content>
            </Alert>
          )}
        </div>
        <RadioQuestion
          name={question.id}
          selectedValue={getAnswer(question.id)}
          onChange={(value) => setAnswer(question.id, value)}
          readOnly={false}
          options={(question.answerOptions || []).map((option) => ({
            value: option.value,
            label: `${option.label}) ${option.displayValue ?? formatOptionValue(option.value)}`,
          }))}
        />
      </Card.Content>
    </Card>
  );

  return (
    <>
      <div className="max-w-4xl mx-auto text-left">
        <Card className="mb-6">
          <Card.Header className="p-6">
            <Card.Title className="text-2xl font-bold">Create New Portfolio Strategy</Card.Title>
            <Card.Description>
              {isTr
                ? `Fill out the questionnaire on behalf of ${selectedClient?.clientName ?? 'the client'}. A request will be sent for their approval.`
                : 'Please answer all questions honestly to determine your investment portfolio strategy.'}
            </Card.Description>
          </Card.Header>
        </Card>

        {isTr && selectedClient && (
          <Alert status="warning" className="mb-6">
            <Alert.Content>
              <Alert.Description>
                You are creating a risk profile request for{' '}
                <strong>{selectedClient.clientName}</strong>. The client will need to approve this
                request before the portfolio is created.
              </Alert.Description>
            </Alert.Content>
          </Alert>
        )}

        {!canCreateMore && (
          <Alert status="danger" className="mb-6">
            <Alert.Content>
              <Alert.Description>You have already created a portfolio strategy.</Alert.Description>
            </Alert.Content>
            <Button
              variant="primary"
              size="sm"
              className="mt-3"
              onPress={() => navigate(ROUTES.OBJECTIVE.GOAL)}
            >
              View Portfolio Strategy
            </Button>
          </Alert>
        )}

        {isLoading && (
          <Card>
            <Card.Content className="p-12 text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4" />
              <p className="text-foreground/50">Loading questionnaire...</p>
            </Card.Content>
          </Card>
        )}

        {!isLoading && canCreateMore && questions.length > 0 && (
          <form onSubmit={handleSubmit}>
            <div className="sticky top-0 z-10">
              <Card className="mb-6">
                <Card.Content className="px-6 py-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-semibold">
                      Progress: {currentAnswers.size} of {questions.length} questions answered
                    </span>
                    <span className="text-sm text-foreground/60">{pct}%</span>
                  </div>
                  <div className="w-full bg-default rounded-full h-2">
                    <div
                      className="bg-accent h-2 rounded-full transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </Card.Content>
              </Card>
            </div>

            <div className="space-y-6 mb-6">
              {questions
                .sort((a, b) => a.sequence - b.sequence)
                .map((question) => renderQuestion(question))}
            </div>

            <Card>
              <Card.Content className="p-6">
                <Button
                  type="submit"
                  variant="primary"
                  className="w-full"
                  size="lg"
                  isDisabled={isSubmitting || currentAnswers.size < questions.length}
                >
                  {submitButtonLabel}
                </Button>
                <p className="text-xs text-foreground/50 text-center mt-2">
                  Please ensure all required questions are answered before submitting
                </p>
              </Card.Content>
            </Card>
          </form>
        )}
      </div>

      {trSuccess && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <Card className="max-w-md mx-4">
            <Card.Content className="p-8 text-center">
              <div className="w-16 h-16 bg-success/20 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg
                  className="w-8 h-8 text-success"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M5 13l4 4L19 7"
                  />
                </svg>
              </div>
              <h3 className="text-lg font-bold mb-2">Request Sent Successfully</h3>
              <p className="text-foreground/60 mb-2">
                A risk profile request ({RISK_LABEL[trSuccess.riskLevel] ?? trSuccess.riskLevel})
                has been sent to <strong>{selectedClient?.clientName}</strong> for approval.
              </p>
              <p className="text-foreground/40 text-sm mb-6">
                The portfolio will be created once the client approves the request.
              </p>
              <Button variant="primary" onPress={() => navigate(ROUTES.OBJECTIVE.GOAL)}>
                Back to Goals
              </Button>
            </Card.Content>
          </Card>
        </div>
      )}

      <ErrorModal
        isOpen={!!submitError}
        textAlign="text-center"
        onClose={() => {
          navigate(ROUTES.OBJECTIVE.GOAL);
        }}
        messages={[submitError]?.filter((msg): msg is string => !!msg)}
      />
    </>
  );
}
