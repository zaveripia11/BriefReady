export const PRIORITY_ORDER = ['estimate', 'build', 'later'];
export const YES_NO_OPTIONS = ['Yes', 'No', 'Not decided yet'];

export function getAnswerStatus(value) {
  const trimmed = typeof value === 'string' ? value.trim() : '';
  if (!trimmed) return 'unanswered';
  if (trimmed === 'Not decided yet') return 'undecided';
  return 'answered';
}

export function formatAnswerText(value) {
  const status = getAnswerStatus(value);
  if (status === 'unanswered') return '[Unanswered]';
  return value.trim();
}

export function countAnsweredQuestions(questions, answers) {
  const list = Array.isArray(questions) ? questions : [];
  let answered = 0;
  let undecided = 0;
  let unanswered = 0;

  list.forEach((item) => {
    const status = getAnswerStatus(answers?.[item.id]);
    if (status === 'answered') answered += 1;
    else if (status === 'undecided') undecided += 1;
    else unanswered += 1;
  });

  return { answered, undecided, unanswered, total: list.length };
}

export function buildClarificationResponsesText(questions, answers, priorityLabel) {
  const list = Array.isArray(questions) ? questions : [];
  if (list.length === 0) return 'No clarification questions.';

  const sections = [];
  PRIORITY_ORDER.forEach((priority) => {
    const group = list.filter((item) => item.priority === priority);
    if (group.length === 0) return;

    const label = priorityLabel?.[priority] ?? priority;
    const lines = group.map((item, index) => {
      const answer = formatAnswerText(answers?.[item.id]);
      return `${index + 1}. ${item.question}\n   Answer: ${answer}`;
    });
    sections.push(`${label.toUpperCase()}\n${lines.join('\n\n')}`);
  });

  return ['BRIEFREADY — CLARIFICATION RESPONSES', '', ...sections].join('\n\n');
}
