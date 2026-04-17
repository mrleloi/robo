import { Card, CardContent, CardHeader, Chip } from '@heroui/react';

import type { Question } from '../types/questionnaire.types';

interface QuestionCardProps {
  readonly question: Question;
  readonly index: number;
}

export function QuestionCard({ question, index }: QuestionCardProps) {
  return (
    <Card className="mb-4">
      <CardHeader className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold text-default-500">
            {question.questionNum ?? `Q${index + 1}`}
          </span>
          <h4 className="text-sm font-semibold">{question.displayName}</h4>
        </div>
        <Chip variant="soft" size="sm" color="default">
          {question.answerType}
        </Chip>
      </CardHeader>
      <CardContent className="pt-0">
        <p className="text-sm text-default-600 mb-3">{question.questionDetail}</p>
        {question.description && (
          <p className="text-xs text-default-400 mb-3">{question.description}</p>
        )}
        {question.answerOptions && question.answerOptions.length > 0 && (
          <div>
            <p className="text-xs font-medium text-default-500 mb-2">Answer Options:</p>
            <div className="space-y-1.5">
              {question.answerOptions.map((option) => (
                <div
                  key={option.value}
                  className="flex items-center justify-between bg-default-50 rounded-lg px-3 py-2"
                >
                  <span className="text-sm text-foreground">{option.label}</span>
                  {option.score !== undefined && (
                    <span className="text-xs text-default-400">Score: {option.score}</span>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
