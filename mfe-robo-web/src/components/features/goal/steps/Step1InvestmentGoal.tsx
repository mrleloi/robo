import { formatOptionValue } from '@/utils/formatOption';

import type { Question, SubmissionAnswer } from '@/types/riskProfile';

import { RadioQuestion } from '@/components/common/forms';

interface Step1ViewQuestionsProps {
  questions: Question[]; // All questions from API
  answers: SubmissionAnswer[]; // Answers from submission
  selectedAnswers: Map<string, string>; // Current selected answers (can be modified)
  isEditMode: boolean;
  onAnswerChange?: (questionId: string, optionId: string) => void;
}

export default function Step1ViewQuestions({
  questions,
  answers,
  selectedAnswers,
  isEditMode,
  onAnswerChange,
}: Step1ViewQuestionsProps) {
  // Sort questions by sequence first
  const sortedQuestions = [...questions].sort((a, b) => a.sequence - b.sequence);

  // Get first half of questions for Step 1
  const halfPoint = Math.ceil(sortedQuestions.length / 2);
  const step1Questions = sortedQuestions.slice(0, halfPoint);

  // Create a map of answers from submission for quick lookup
  const answerMap = new Map<string, SubmissionAnswer>();
  answers.forEach((answer) => {
    answerMap.set(answer.questionId, answer);
  });

  return (
    <div className="space-y-5 text-sm text-left">
      {step1Questions.map((question) => {
        // Use selectedAnswers first, fallback to submission answer
        const selectedValue =
          selectedAnswers.get(question.id) || answerMap.get(question.id)?.answer || '';

        // Check if selected value matches any available option
        const optionValues = (question.answerOptions || []).map((o) => o.value);
        const hasMatchingOption = !selectedValue || optionValues.includes(selectedValue);

        return (
          <div key={question.id}>
            <RadioQuestion
              questionNumber={question.questionNum || question.sequence.toString()}
              question={question.questionDetail}
              name={`question_${question.id}`}
              selectedValue={selectedValue}
              onChange={(value) => onAnswerChange?.(question.id, value)}
              readOnly={!isEditMode}
              options={(question.answerOptions || []).map((option) => ({
                value: option.value,
                label: `${option.label}) ${option.displayValue ?? formatOptionValue(option.value)}`,
              }))}
            />
            {!hasMatchingOption && (
              <p className="pl-6 mt-1 text-xs text-gray-500 italic">
                Previously answered: {formatOptionValue(selectedValue)}
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}
