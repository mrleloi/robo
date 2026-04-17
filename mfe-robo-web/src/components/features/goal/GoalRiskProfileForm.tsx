import { useMemo, useState } from 'react';

import type { Portfolio } from '@/apis/portfolio';
import { Button, Card, Chip } from '@heroui/react';

import { QUESTIONNAIRE_GOALS } from '@/types/riskProfile';

import { useQuestions } from '@/hooks/profiles/useRiskProfileQueries';

import Step1ViewQuestions from './steps/Step1InvestmentGoal';
import Step2ViewQuestions from './steps/Step2RiskProfile';

const RISK_CHIP_COLOR: Record<string, 'success' | 'warning' | 'danger'> = {
  low: 'success',
  medium: 'warning',
  high: 'danger',
};

const RISK_LABEL: Record<string, string> = {
  low: 'Conservative',
  medium: 'Moderate',
  high: 'Aggressive',
};

interface ViewGoalRiskProfileProps {
  portfolio: {
    portfolioId: string;
    accountNumber: string;
    goalName: string;
    portfolioValue: number;
    riskProfileType: string;
    riskLevel?: string;
    portfolio: Portfolio;
  };
  onClose: () => void;
  showHeader?: boolean;
}

export default function GoalRiskProfileForm({
  portfolio: portfolioRow,
  onClose,
  showHeader = true,
}: ViewGoalRiskProfileProps) {
  const [currentStep, setCurrentStep] = useState(1);

  const submissionData = portfolioRow?.portfolio?.submission;
  const questionGoal =
    (submissionData?.questionGoal as 'RISK_PROFILE' | 'KYC') || QUESTIONNAIRE_GOALS.RISK_PROFILE;

  const { data: questionsData, isLoading } = useQuestions(questionGoal);
  const questions = questionsData || [];
  const totalSteps = 2;

  const answers = useMemo(() => {
    if (!submissionData?.answers) return new Map<string, string>();
    const answerMap = new Map<string, string>();
    submissionData.answers.forEach((ans) => {
      answerMap.set(ans.questionId, ans.answer);
    });
    return answerMap;
  }, [submissionData]);

  if (isLoading || questions.length === 0) {
    return (
      <div className="p-6 flex items-center justify-center h-48">
        <p className="text-foreground/50">Loading questions...</p>
      </div>
    );
  }

  return (
    <div>
      {showHeader && (
        <Card className="mb-4">
          <Card.Content className="p-5">
            <div className="flex flex-col md:flex-row md:items-center gap-4">
              <div className="flex-1">
                <p className="text-xs text-foreground/40">Account</p>
                <p className="font-semibold">{portfolioRow?.accountNumber || 'N/A'}</p>
              </div>
              <div className="flex-1">
                <p className="text-xs text-foreground/40">Goal Name</p>
                <p className="font-semibold">{portfolioRow?.goalName || 'N/A'}</p>
              </div>
              <div>
                <p className="text-xs text-foreground/40 mb-1">Risk Level</p>
                <Chip
                  size="sm"
                  color={RISK_CHIP_COLOR[portfolioRow?.riskLevel ?? ''] ?? 'default'}
                  variant="soft"
                >
                  {RISK_LABEL[portfolioRow?.riskLevel ?? ''] ?? portfolioRow?.riskLevel ?? 'N/A'}
                </Chip>
              </div>
            </div>
          </Card.Content>
        </Card>
      )}

      <div className="px-1 py-4 space-y-6">
        <div className="flex items-center justify-between">
          <p className="text-sm text-foreground/50">
            Page {currentStep} of {totalSteps}
          </p>
        </div>

        <div className="min-h-[300px]">
          {currentStep === 1 && (
            <Step1ViewQuestions
              questions={questions}
              answers={submissionData?.answers || []}
              selectedAnswers={answers}
              isEditMode={false}
              onAnswerChange={() => {}}
            />
          )}
          {currentStep === 2 && (
            <Step2ViewQuestions
              questions={questions}
              answers={submissionData?.answers || []}
              selectedAnswers={answers}
              isEditMode={false}
              onAnswerChange={() => {}}
            />
          )}
        </div>

        <div className="flex items-center gap-3 pt-2">
          {showHeader && (
            <Button variant="outline" size="sm" onPress={onClose}>
              Close
            </Button>
          )}
          {currentStep > 1 && (
            <Button variant="outline" size="sm" onPress={() => setCurrentStep(1)}>
              Previous
            </Button>
          )}
          {currentStep < totalSteps && (
            <Button variant="primary" size="sm" onPress={() => setCurrentStep(2)}>
              Next
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
