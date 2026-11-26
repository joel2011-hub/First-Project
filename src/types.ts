export type GradeBand = 'high';

export type GradeLevel = '10' | '11' | '12';

export type SubjectId =
  | 'ela'
  | 'math'
  | 'biology'
  | 'economics'
  | 'social-studies'
  | 'spanish'
  | 'music'
  | 'computer-science';

export type Difficulty = 'foundational' | 'standard' | 'challenge';

export type AppView =
  | 'dashboard'
  | 'subjects'
  | 'study'
  | 'quiz'
  | 'worksheet'
  | 'progress'
  | 'access';

export type UserRole = 'admin' | 'student';
export type AccessStatus = 'active' | 'pending' | 'revoked';
export type AccessMode = 'approval' | 'open';

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  grade: GradeLevel;
  reducedMotion: boolean;
  role: UserRole;
  status: AccessStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AccessSettings {
  accessMode: AccessMode;
  welcomeNote: string;
  updatedBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ApprovedInvite {
  id: string;
  email: string;
  note: string;
  invitedBy: string;
  createdAt?: unknown;
}

export interface TopicSuggestion {
  id: string;
  title: string;
  summary: string;
  gradeBands: GradeBand[];
  estimatedMinutes: number;
}

export interface SubjectDefinition {
  id: SubjectId;
  name: string;
  shortName: string;
  category: 'Core' | 'STEM' | 'Humanities' | 'World & Creative';
  accentColor: 'blue' | 'red' | 'yellow' | 'green';
  description: string;
  recommendedBands: GradeBand[];
  topics: TopicSuggestion[];
}

export interface StudyPlanItem {
  id: string;
  subjectId: SubjectId;
  topic: string;
  mode: 'study' | 'quiz' | 'worksheet';
  minutes: number;
  completed: boolean;
}

export interface StudyStep {
  stepNumber: number;
  heading: string;
  explanation: string;
  example?: string;
}

export interface StudyVocabulary {
  term: string;
  definition: string;
}

export interface StudyGuide {
  id: string;
  subjectId: SubjectId;
  grade: GradeLevel;
  topic: string;
  difficulty: Difficulty;
  assumptionNote?: string | null;
  overview: string;
  whyItMatters: string;
  steps: StudyStep[];
  workedExample: {
    prompt: string;
    solutionSteps: string[];
    takeaway: string;
  };
  vocabulary: StudyVocabulary[];
  commonMisconception: {
    myth: string;
    reality: string;
  };
  checkQuestion: {
    prompt: string;
    answer: string;
  };
  createdAt: string;
  source: 'sample' | 'gemini';
  sources?: GroundedSource[];
}

export interface GroundedSource {
  title: string;
  uri: string;
}

export interface SearchGroundingResult {
  query: string;
  answer: string;
  sources: GroundedSource[];
  searchQueries: string[];
  createdAt: string;
}

export interface QuizQuestion {
  id: string;
  type: 'multiple-choice' | 'short-answer';
  prompt: string;
  choices?: string[];
  correctAnswer: string;
  acceptedAnswers?: string[];
  keywords?: string[];
  explanation: string;
  hint?: string;
}

export interface QuizSession {
  id: string;
  subjectId: SubjectId;
  grade: GradeLevel;
  topic: string;
  difficulty: Difficulty;
  assumptionNote?: string | null;
  questions: QuizQuestion[];
  createdAt: string;
  source: 'sample' | 'gemini';
  sources?: GroundedSource[];
}

export interface QuizAttempt {
  id: string;
  quizId: string;
  subjectId: SubjectId;
  grade: GradeLevel;
  topic: string;
  difficulty: Difficulty;
  score: number;
  correctCount: number;
  totalCount: number;
  answers: Record<string, string>;
  missedQuestions: Array<{
    question: QuizQuestion;
    userAnswer: string;
  }>;
  completedAt: string;
  questions: QuizQuestion[];
}

export type WorksheetQuestionType =
  | 'vocabulary'
  | 'diagram-labeling'
  | 'multiple-choice'
  | 'short-answer';

export interface WorksheetItem {
  id: string;
  number: number;
  type: WorksheetQuestionType;
  prompt: string;
  wordBank?: string[];
  choices?: string[];
  answer: string;
  explanation: string;
}

export interface WorksheetSection {
  id: string;
  title: string;
  instructions: string;
  type: WorksheetQuestionType;
  diagramKey?: 'eukaryotic-cell' | 'earth-layers' | 'water-cycle' | 'none';
  diagramCaption?: string;
  items: WorksheetItem[];
}

export interface WorksheetDocument {
  id: string;
  title: string;
  subjectId: SubjectId;
  grade: GradeLevel;
  topic: string;
  difficulty: Difficulty;
  assumptionNote?: string | null;
  estimatedMinutes: number;
  learningObjective: string;
  sections: WorksheetSection[];
  createdAt: string;
  source: 'sample' | 'gemini';
  sources?: GroundedSource[];
}

export interface SavedWorksheetRecord {
  id: string;
  worksheet: WorksheetDocument;
  userResponses: Record<string, string>;
  savedAt: string;
}

export interface RecentTopicEntry {
  id: string;
  subjectId: SubjectId;
  topic: string;
  mode: 'study' | 'quiz' | 'worksheet';
  timestamp: string;
}

export interface AppPreferences {
  studentName: string;
  grade: GradeLevel;
  reducedMotion: boolean;
  useSearchGrounding: boolean;
}
