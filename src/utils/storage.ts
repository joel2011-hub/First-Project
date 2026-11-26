import {
  INITIAL_QUIZ_ATTEMPTS,
  INITIAL_RECENT_TOPICS,
  INITIAL_SAVED_WORKSHEETS,
  INITIAL_STUDY_PLAN,
  SUBJECTS,
} from '../data/curriculum';
import type {
  AppPreferences,
  QuizAttempt,
  RecentTopicEntry,
  SavedWorksheetRecord,
  StudyGuide,
  StudyPlanItem,
  SubjectId,
} from '../types';
import { isValidGrade } from './studyLogic';

const VALID_SUBJECT_IDS = new Set<SubjectId>(SUBJECTS.map((s) => s.id));

const KEYS = {
  PREFERENCES: 'joel_study_prefs_v1',
  STUDY_PLAN: 'joel_study_plan_v1',
  RECENT_TOPICS: 'joel_study_recent_v1',
  STUDY_GUIDES: 'joel_study_guides_v1',
  QUIZ_ATTEMPTS: 'joel_study_quizzes_v1',
  WORKSHEETS: 'joel_study_worksheets_v1',
};

function readJson<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function getDefaultPreferences(): AppPreferences {
  const systemReduced =
    typeof window !== 'undefined' &&
    Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  return {
    studentName: 'Joel',
    grade: '10',
    reducedMotion: systemReduced,
    useSearchGrounding: true,
  };
}

export function loadPreferences(): AppPreferences {
  const defaults = getDefaultPreferences();
  const loaded = readJson<Partial<AppPreferences>>(KEYS.PREFERENCES, defaults);
  return {
    studentName:
      typeof loaded.studentName === 'string' && loaded.studentName.trim()
        ? loaded.studentName
        : defaults.studentName,
    grade: isValidGrade(String(loaded.grade)) ? (loaded.grade as AppPreferences['grade']) : '10',
    reducedMotion:
      typeof loaded.reducedMotion === 'boolean' ? loaded.reducedMotion : defaults.reducedMotion,
    useSearchGrounding:
      typeof loaded.useSearchGrounding === 'boolean'
        ? loaded.useSearchGrounding
        : defaults.useSearchGrounding,
  };
}

export function savePreferences(prefs: AppPreferences): void {
  writeJson(KEYS.PREFERENCES, prefs);
}

export function loadStudyPlan(): StudyPlanItem[] {
  const items = readJson<StudyPlanItem[]>(KEYS.STUDY_PLAN, INITIAL_STUDY_PLAN);
  const filtered = items.filter((item) => VALID_SUBJECT_IDS.has(item.subjectId));
  return filtered.length > 0 ? filtered : INITIAL_STUDY_PLAN;
}

export function saveStudyPlan(plan: StudyPlanItem[]): void {
  writeJson(KEYS.STUDY_PLAN, plan);
}

export function loadRecentTopics(): RecentTopicEntry[] {
  const items = readJson<RecentTopicEntry[]>(KEYS.RECENT_TOPICS, INITIAL_RECENT_TOPICS);
  return items.filter((item) => VALID_SUBJECT_IDS.has(item.subjectId));
}

export function saveRecentTopics(items: RecentTopicEntry[]): void {
  writeJson(KEYS.RECENT_TOPICS, items.slice(0, 12));
}

export function loadSavedGuides(): StudyGuide[] {
  return readJson<StudyGuide[]>(KEYS.STUDY_GUIDES, []);
}

export function saveStudyGuides(guides: StudyGuide[]): void {
  writeJson(KEYS.STUDY_GUIDES, guides.slice(0, 15));
}

export function loadQuizAttempts(): QuizAttempt[] {
  const items = readJson<QuizAttempt[]>(KEYS.QUIZ_ATTEMPTS, INITIAL_QUIZ_ATTEMPTS);
  return items.filter((item) => VALID_SUBJECT_IDS.has(item.subjectId));
}

export function saveQuizAttempts(attempts: QuizAttempt[]): void {
  writeJson(KEYS.QUIZ_ATTEMPTS, attempts.slice(0, 25));
}

export function loadSavedWorksheets(): SavedWorksheetRecord[] {
  const items = readJson<SavedWorksheetRecord[]>(KEYS.WORKSHEETS, INITIAL_SAVED_WORKSHEETS);
  return items.filter((item) => VALID_SUBJECT_IDS.has(item.worksheet.subjectId));
}

export function saveWorksheets(records: SavedWorksheetRecord[]): void {
  writeJson(KEYS.WORKSHEETS, records.slice(0, 25));
}
