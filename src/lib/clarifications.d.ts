export const PRIORITY_ORDER: readonly ['estimate', 'build', 'later'];
export const YES_NO_OPTIONS: readonly ['Yes', 'No', 'Not decided yet'];

export type AnswerStatus = 'unanswered' | 'undecided' | 'answered';

export function getAnswerStatus(value?: string): AnswerStatus;
export function formatAnswerText(value?: string): string;
export function countAnsweredQuestions(
  questions: Array<{ id: string }>,
  answers: Record<string, string>
): { answered: number; undecided: number; unanswered: number; total: number };
export function buildClarificationResponsesText(
  questions: Array<{ id: string; question: string; priority: 'estimate' | 'build' | 'later' }>,
  answers: Record<string, string>,
  priorityLabel: Record<'estimate' | 'build' | 'later', string>
): string;
