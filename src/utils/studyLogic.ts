import type {
  Difficulty,
  GradeBand,
  GradeLevel,
  QuizAttempt,
  QuizQuestion,
  SavedWorksheetRecord,
  SubjectId,
} from '../types';

export const GRADE_LEVELS: Array<{
  grade: GradeLevel;
  label: string;
  band: GradeBand;
  bandLabel: string;
}> = [
  { grade: '10', label: '10th Grade', band: 'high', bandLabel: 'High School (10–12)' },
  { grade: '11', label: '11th Grade', band: 'high', bandLabel: 'High School (10–12)' },
  { grade: '12', label: '12th Grade', band: 'high', bandLabel: 'High School (10–12)' },
];

export function isValidGrade(value: string): value is GradeLevel {
  return value === '10' || value === '11' || value === '12';
}

export function getGradeBandForGrade(_grade: GradeLevel): GradeBand {
  return 'high';
}

export function getGradeLabel(grade: GradeLevel): string {
  const found = GRADE_LEVELS.find((item) => item.grade === grade);
  return found ? found.label : `Grade ${grade}`;
}

export function getDefaultDifficultyForGrade(grade: GradeLevel): Difficulty {
  if (grade === '10') return 'standard';
  return 'challenge';
}

export function getDefaultQuestionCount(
  grade: GradeLevel,
  mode: 'quiz' | 'worksheet'
): number {
  if (mode === 'quiz') {
    return grade === '10' ? 5 : 6;
  }
  return grade === '10' ? 8 : 10;
}

export function normalizeTopicInput(
  rawTopic: string,
  subjectName: string,
  grade: GradeLevel,
  fallbackTopic: string
): { resolvedTopic: string; assumptionNote: string | null } {
  const trimmed = rawTopic.trim();
  if (!trimmed) {
    return {
      resolvedTopic: fallbackTopic,
      assumptionNote: `No specific topic was typed, so we selected "${fallbackTopic}" as a great ${getGradeLabel(
        grade
      )} starting point in ${subjectName}.`,
    };
  }
  if (trimmed.length < 4 || /^(help|stuff|anything|general|practice|review|test)$/i.test(trimmed)) {
    return {
      resolvedTopic: fallbackTopic,
      assumptionNote: `Your request "${trimmed}" was broad, so we focused on "${fallbackTopic}" for ${getGradeLabel(
        grade
      )} ${subjectName}.`,
    };
  }
  return {
    resolvedTopic: trimmed,
    assumptionNote: null,
  };
}

function normalizeAnswerText(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^\w\s./-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function evaluateAnswer(
  question: QuizQuestion,
  rawUserAnswer: string
): { isCorrect: boolean; feedbackNote: string } {
  const userNorm = normalizeAnswerText(rawUserAnswer);
  if (!userNorm) {
    return {
      isCorrect: false,
      feedbackNote: 'No answer was entered for this question.',
    };
  }

  if (question.type === 'multiple-choice') {
    const correctNorm = normalizeAnswerText(question.correctAnswer);
    const isCorrect = userNorm === correctNorm;
    return {
      isCorrect,
      feedbackNote: isCorrect
        ? 'Correct choice!'
        : `You selected "${rawUserAnswer.trim()}", while the correct answer is "${question.correctAnswer}".`,
    };
  }

  const candidates = [question.correctAnswer, ...(question.acceptedAnswers ?? [])].map(
    normalizeAnswerText
  );

  if (candidates.some((cand) => cand && (userNorm === cand || userNorm.includes(cand) || (cand.includes(userNorm) && userNorm.length >= 4)))) {
    return {
      isCorrect: true,
      feedbackNote: 'Great short-answer response! It captures the key idea.',
    };
  }

  if (question.keywords && question.keywords.length > 0) {
    const normalizedKeywords = question.keywords.map(normalizeAnswerText).filter(Boolean);
    const matched = normalizedKeywords.filter((kw) => userNorm.includes(kw));
    const threshold = normalizedKeywords.length <= 2 ? normalizedKeywords.length : Math.ceil(normalizedKeywords.length * 0.6);
    if (matched.length >= threshold && threshold > 0) {
      return {
        isCorrect: true,
        feedbackNote: 'Nice work! Your explanation included the essential concepts.',
      };
    }
  }

  return {
    isCorrect: false,
    feedbackNote: `Compare your answer with the model response: "${question.correctAnswer}".`,
  };
}

export function calculateQuizScore(
  questions: QuizQuestion[],
  answers: Record<string, string>
): {
  correctCount: number;
  totalCount: number;
  percentage: number;
  missedQuestions: Array<{ question: QuizQuestion; userAnswer: string }>;
} {
  const totalCount = questions.length;
  if (totalCount === 0) {
    return { correctCount: 0, totalCount: 0, percentage: 0, missedQuestions: [] };
  }

  let correctCount = 0;
  const missedQuestions: Array<{ question: QuizQuestion; userAnswer: string }> = [];

  for (const q of questions) {
    const userAnswer = answers[q.id] ?? '';
    const { isCorrect } = evaluateAnswer(q, userAnswer);
    if (isCorrect) {
      correctCount += 1;
    } else {
      missedQuestions.push({ question: q, userAnswer });
    }
  }

  const percentage = Math.round((correctCount / totalCount) * 100);
  return { correctCount, totalCount, percentage, missedQuestions };
}

export function computeSubjectProgress(
  subjectId: SubjectId,
  quizAttempts: QuizAttempt[],
  worksheets: SavedWorksheetRecord[],
  studiedTopicsCount: number
): {
  quizzesCompleted: number;
  worksheetsCompleted: number;
  averageScore: number | null;
  masteryPercent: number;
} {
  const subjectQuizzes = quizAttempts.filter((a) => a.subjectId === subjectId);
  const subjectWorksheets = worksheets.filter((w) => w.worksheet.subjectId === subjectId);

  const quizzesCompleted = subjectQuizzes.length;
  const worksheetsCompleted = subjectWorksheets.length;

  const averageScore =
    quizzesCompleted > 0
      ? Math.round(
          subjectQuizzes.reduce((sum, item) => sum + item.score, 0) / quizzesCompleted
        )
      : null;

  // Mastery blends quiz performance with steady study & worksheet practice (capped at 100)
  const practicePoints = Math.min(35, studiedTopicsCount * 8 + worksheetsCompleted * 10);
  const quizWeight = averageScore !== null ? Math.round(averageScore * 0.65) : 0;
  const masteryPercent = Math.min(100, practicePoints + quizWeight);

  return {
    quizzesCompleted,
    worksheetsCompleted,
    averageScore,
    masteryPercent,
  };
}
