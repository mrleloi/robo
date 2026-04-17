export enum QuestionnaireStatus {
  DRAFT = 'draft',
  ACTIVE = 'active',
  CLOSED = 'closed',
  ARCHIVED = 'archived',
}

export enum QuestionType {
  MULTIPLE_CHOICE = 'multiple_choice',
  SINGLE_CHOICE = 'single_choice',
  TEXT = 'text',
  NUMERIC = 'numeric',
  RATING = 'rating',
  DATE = 'date',
}

export enum AssignmentStatus {
  ASSIGNED = 'assigned',
  IN_PROGRESS = 'in_progress',
  COMPLETED = 'completed',
}

export enum SubmissionStatus {
  DRAFT = 'draft',
  COMPLETE = 'complete',
  SUBMITTED = 'submitted',
}
