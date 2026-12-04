// The eight quiz questions. Links already sent by email store answers by position, so add new
// options at the END of a list and never reorder or remove one.

export type QuestionId =
  | 'experience'
  | 'score'
  | 'miss'
  | 'loses'
  | 'practice'
  | 'goal'
  | 'location'
  | 'lesson';

export type Option = { id: string; label: string; hint?: string };
export type Question = {
  id: QuestionId;
  // Short name shown to the team in Ledge.
  label: string;
  prompt: string;
  options: readonly Option[];
};

export const QUESTIONS: readonly Question[] = [
  {
    id: 'experience',
    label: 'Playing for',
    prompt: 'How long have you played golf?',
    options: [
      { id: 'under_1', label: 'Less than a year' },
      { id: '1_3', label: '1 to 3 years' },
      { id: '3_10', label: '3 to 10 years' },
      { id: '10_plus', label: 'More than 10 years' },
    ],
  },
  {
    id: 'score',
    label: 'Typical score',
    prompt: 'What do you usually shoot for 18 holes?',
    options: [
      { id: 'never', label: "I've never kept score" },
      { id: '100_plus', label: '100 or more' },
      { id: '90s', label: '90 to 99' },
      { id: '80s', label: '80 to 89' },
      { id: 'under_80', label: 'Under 80' },
    ],
  },
  {
    id: 'miss',
    label: 'Most common miss',
    prompt: "What's your most common miss?",
    options: [
      { id: 'slice', label: 'Slice', hint: 'Curves right, for a right-hander' },
      { id: 'hook', label: 'Hook', hint: 'Curves left, for a right-hander' },
      { id: 'top', label: 'Topped', hint: 'The ball runs along the ground' },
      { id: 'fat', label: 'Fat', hint: 'The club hits the ground first' },
      { id: 'inconsistent', label: 'Inconsistent', hint: 'A bit of everything' },
    ],
  },
  {
    id: 'loses',
    label: 'Loses most shots',
    prompt: 'Where do you lose the most shots?',
    options: [
      { id: 'tee', label: 'Off the tee' },
      { id: 'approach', label: 'Approach shots' },
      { id: 'short_game', label: 'Short game', hint: 'Chips, pitches and bunkers' },
      { id: 'putting', label: 'Putting' },
    ],
  },
  {
    id: 'practice',
    label: 'Practises',
    prompt: 'How often do you practise?',
    options: [
      { id: 'rarely', label: 'Rarely or never' },
      { id: 'monthly', label: 'Once or twice a month' },
      { id: 'weekly', label: 'About once a week' },
      { id: 'often', label: 'Twice a week or more' },
    ],
  },
  {
    id: 'goal',
    label: 'Goal for next season',
    prompt: "What's your goal for next season?",
    options: [
      { id: 'break_100', label: 'Break 100' },
      { id: 'break_90', label: 'Break 90' },
      { id: 'break_80', label: 'Break 80' },
      { id: 'consistency', label: 'Hit it more consistently' },
      { id: 'enjoy', label: 'Enjoy the game more' },
    ],
  },
  {
    id: 'location',
    label: 'Plays in',
    prompt: 'Where do you play?',
    options: [
      { id: 'richmond', label: 'Richmond' },
      { id: 'vancouver', label: 'Vancouver' },
      { id: 'burnaby', label: 'Burnaby' },
      { id: 'surrey_delta', label: 'Surrey or Delta' },
      { id: 'metro_other', label: 'Elsewhere in Metro Vancouver' },
      { id: 'elsewhere', label: 'Somewhere else' },
    ],
  },
  {
    id: 'lesson',
    label: 'Had a lesson',
    prompt: 'Have you ever had a golf lesson?',
    options: [
      { id: 'never', label: 'Never' },
      { id: 'long_ago', label: 'Yes, a long time ago' },
      { id: 'recent', label: 'Yes, in the last couple of years' },
    ],
  },
];

export type Answers = Record<QuestionId, string>;

// What the browser sent → a full, valid set of answers, or null.
export function parseAnswers(value: unknown): Answers | null {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return null;
  const given = value as Record<string, unknown>;
  const out = {} as Answers;
  for (const question of QUESTIONS) {
    const answer = given[question.id];
    if (typeof answer !== 'string' || !question.options.some((o) => o.id === answer)) return null;
    out[question.id] = answer;
  }
  return out;
}

// Answers as option positions, in question order (kept short for the emailed link).
export function encodeAnswers(answers: Answers): number[] {
  return QUESTIONS.map((q) => q.options.findIndex((o) => o.id === answers[q.id]));
}

export function decodeAnswers(value: unknown): Answers | null {
  if (!Array.isArray(value) || value.length !== QUESTIONS.length) return null;
  const out = {} as Answers;
  for (let i = 0; i < QUESTIONS.length; i++) {
    const option = typeof value[i] === 'number' ? QUESTIONS[i].options[value[i]] : undefined;
    if (!option) return null;
    out[QUESTIONS[i].id] = option.id;
  }
  return out;
}

export function answerLabel(id: QuestionId, answers: Answers): string {
  const question = QUESTIONS.find((q) => q.id === id);
  return question?.options.find((o) => o.id === answers[id])?.label ?? answers[id];
}
