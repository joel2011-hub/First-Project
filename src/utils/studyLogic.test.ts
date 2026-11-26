import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateQuizScore,
  computeSubjectProgress,
  evaluateAnswer,
  getDefaultDifficultyForGrade,
  getDefaultQuestionCount,
  getGradeBandForGrade,
  isValidGrade,
  normalizeTopicInput,
} from './studyLogic';
import type { QuizAttempt, QuizQuestion, SavedWorksheetRecord } from '../types';

test('grade band and sensible defaults adapt across Grades 10-12', () => {
  assert.equal(isValidGrade('10'), true);
  assert.equal(isValidGrade('11'), true);
  assert.equal(isValidGrade('12'), true);
  assert.equal(isValidGrade('8'), false);

  assert.equal(getGradeBandForGrade('10'), 'high');
  assert.equal(getGradeBandForGrade('12'), 'high');

  assert.equal(getDefaultDifficultyForGrade('10'), 'standard');
  assert.equal(getDefaultDifficultyForGrade('11'), 'challenge');
  assert.equal(getDefaultDifficultyForGrade('12'), 'challenge');

  assert.equal(getDefaultQuestionCount('10', 'quiz'), 5);
  assert.equal(getDefaultQuestionCount('11', 'quiz'), 6);
  assert.equal(getDefaultQuestionCount('10', 'worksheet'), 8);
  assert.equal(getDefaultQuestionCount('12', 'worksheet'), 10);
});

test('normalizeTopicInput makes a stated assumption when topic is blank or vague', () => {
  const emptyResult = normalizeTopicInput('', 'Biology', '10', 'Cell Transport: Diffusion, Osmosis & Active Transport');
  assert.equal(emptyResult.resolvedTopic, 'Cell Transport: Diffusion, Osmosis & Active Transport');
  assert.ok(emptyResult.assumptionNote?.includes('No specific topic'));

  const vagueResult = normalizeTopicInput('review', 'Economics', '11', 'Supply, Demand & Market Equilibrium');
  assert.equal(vagueResult.resolvedTopic, 'Supply, Demand & Market Equilibrium');
  assert.ok(vagueResult.assumptionNote?.includes('broad'));

  const specificResult = normalizeTopicInput('Photosynthesis', 'Biology', '10', 'Cell Structure');
  assert.equal(specificResult.resolvedTopic, 'Photosynthesis');
  assert.equal(specificResult.assumptionNote, null);
});

test('evaluateAnswer handles both multiple-choice and keyword-based short answers', () => {
  const mcQuestion: QuizQuestion = {
    id: 'q1',
    type: 'multiple-choice',
    prompt: 'Which organelle produces ATP in eukaryotic cells?',
    choices: ['Nucleus', 'Mitochondria', 'Golgi apparatus', 'Ribosome'],
    correctAnswer: 'Mitochondria',
    explanation: 'Mitochondria carry out cellular respiration to make ATP.',
  };

  assert.equal(evaluateAnswer(mcQuestion, 'Mitochondria').isCorrect, true);
  assert.equal(evaluateAnswer(mcQuestion, 'Nucleus').isCorrect, false);

  const saQuestion: QuizQuestion = {
    id: 'q2',
    type: 'short-answer',
    prompt: 'Explain the main job of chloroplasts in plant cells.',
    correctAnswer: 'Chloroplasts perform photosynthesis to convert sunlight into chemical energy (glucose).',
    acceptedAnswers: ['photosynthesis', 'make food from sunlight'],
    keywords: ['photosynthesis', 'sunlight'],
    explanation: 'Chloroplasts absorb light energy for photosynthesis.',
  };

  assert.equal(evaluateAnswer(saQuestion, 'They do photosynthesis using sunlight.').isCorrect, true);
  assert.equal(evaluateAnswer(saQuestion, 'They store DNA in the cell.').isCorrect, false);
});

test('calculateQuizScore computes accuracy percentage and missed questions accurately', () => {
  const questions: QuizQuestion[] = [
    {
      id: 'q1',
      type: 'multiple-choice',
      prompt: '2 + 3 = ?',
      choices: ['4', '5', '6', '7'],
      correctAnswer: '5',
      explanation: '2 plus 3 equals 5.',
    },
    {
      id: 'q2',
      type: 'short-answer',
      prompt: 'What is 10 divided by 2?',
      correctAnswer: '5',
      acceptedAnswers: ['five'],
      explanation: '10 / 2 = 5.',
    },
  ];

  const result = calculateQuizScore(questions, { q1: '5', q2: '4' });
  assert.equal(result.correctCount, 1);
  assert.equal(result.totalCount, 2);
  assert.equal(result.percentage, 50);
  assert.equal(result.missedQuestions.length, 1);
  assert.equal(result.missedQuestions[0].question.id, 'q2');
});

test('computeSubjectProgress combines quiz averages and study/worksheet activity', () => {
  const attempts: QuizAttempt[] = [
    {
      id: 'a1',
      quizId: 'qz1',
      subjectId: 'biology',
      grade: '10',
      topic: 'Cell Transport',
      difficulty: 'standard',
      score: 80,
      correctCount: 4,
      totalCount: 5,
      answers: {},
      missedQuestions: [],
      completedAt: '2026-11-26T10:00:00Z',
      questions: [],
    },
  ];
  const worksheets: SavedWorksheetRecord[] = [
    {
      id: 'w1',
      worksheet: {
        id: 'ws1',
        title: 'Cell Transport Practice',
        subjectId: 'biology',
        grade: '10',
        topic: 'Cell Transport',
        difficulty: 'standard',
        estimatedMinutes: 15,
        learningObjective: 'Analyze osmosis and active transport.',
        sections: [],
        createdAt: '2026-11-26T10:00:00Z',
        source: 'sample',
      },
      userResponses: {},
      savedAt: '2026-11-26T10:05:00Z',
    },
  ];

  const stats = computeSubjectProgress('biology', attempts, worksheets, 2);
  assert.equal(stats.quizzesCompleted, 1);
  assert.equal(stats.worksheetsCompleted, 1);
  assert.equal(stats.averageScore, 80);
  assert.equal(stats.masteryPercent, 78);
});

import { getDefaultPreferences, loadPreferences } from './storage';

test('app default preferences initialize grade 10, calm motion false, and search grounding true', () => {
  const defaults = getDefaultPreferences();
  assert.equal(defaults.grade, '10');
  assert.equal(defaults.reducedMotion, false);
  assert.equal(defaults.useSearchGrounding, true);

  const loaded = loadPreferences();
  assert.equal(loaded.grade, '10');
  assert.equal(loaded.useSearchGrounding, true);
});
