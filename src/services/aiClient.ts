import type {
  Difficulty,
  GradeLevel,
  QuizSession,
  SearchGroundingResult,
  StudyGuide,
  SubjectId,
  WorksheetDocument,
} from '../types';

export interface AIStatusResponse {
  configured: boolean;
  provider: string;
  model: string;
}

export class AIRequestError extends Error {
  status: number;
  code: string;

  constructor(message: string, status = 500, code = 'AI_ERROR') {
    super(message);
    this.name = 'AIRequestError';
    this.status = status;
    this.code = code;
  }
}

async function postJson<T>(url: string, body: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch {
    throw new AIRequestError(
      'Unable to reach the study server. Please check your connection and try again.',
      0,
      'NETWORK_ERROR'
    );
  }

  let data: Record<string, unknown> = {};
  try {
    data = (await response.json()) as Record<string, unknown>;
  } catch {
    // Non-JSON fallback
  }

  if (!response.ok) {
    const message =
      typeof data.error === 'string'
        ? data.error
        : 'The AI study service could not complete this request.';
    const code = typeof data.code === 'string' ? data.code : 'SERVER_ERROR';
    throw new AIRequestError(message, response.status, code);
  }

  return data as T;
}

export async function fetchAIStatus(): Promise<AIStatusResponse> {
  try {
    const res = await fetch('/api/status');
    if (!res.ok) {
      return { configured: false, provider: 'gemini', model: 'gemini-4-hydrogen' };
    }
    return (await res.json()) as AIStatusResponse;
  } catch {
    return { configured: false, provider: 'gemini', model: 'gemini-4-hydrogen' };
  }
}

export async function searchWithGrounding(params: {
  query: string;
  grade?: GradeLevel;
  subjectName?: string;
}): Promise<SearchGroundingResult> {
  return postJson<SearchGroundingResult>('/api/search', params);
}

export async function generateStudyGuide(params: {
  subjectId: SubjectId;
  subjectName: string;
  grade: GradeLevel;
  topic: string;
  difficulty: Difficulty;
  followUpQuestion?: string;
  useSearchGrounding?: boolean;
}): Promise<StudyGuide> {
  return postJson<StudyGuide>('/api/study', params);
}

export async function generateQuiz(params: {
  subjectId: SubjectId;
  subjectName: string;
  grade: GradeLevel;
  topic: string;
  difficulty: Difficulty;
  questionCount: number;
  useSearchGrounding?: boolean;
}): Promise<QuizSession> {
  return postJson<QuizSession>('/api/quiz', params);
}

export async function generateWorksheet(params: {
  subjectId: SubjectId;
  subjectName: string;
  grade: GradeLevel;
  topic: string;
  difficulty: Difficulty;
  questionCount: number;
  focusStyle?: string;
  useSearchGrounding?: boolean;
}): Promise<WorksheetDocument> {
  return postJson<WorksheetDocument>('/api/worksheet', params);
}
