import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { GoogleGenAI, Type } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const MODEL_NAME = 'gemini-4-hydrogen';

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function gradeBandDescriptor(grade: string): string {
  if (grade === '10') {
    return 'High School Grade 10 (Sophomore) — use clear academic terminology, concrete worked examples, and structured analytical reasoning.';
  }
  if (grade === '11') {
    return 'High School Grade 11 (Junior) — use rigorous subject vocabulary, multi-step analysis, and college-preparatory depth.';
  }
  return 'High School Grade 12 (Senior) — use advanced analytical framing, precise academic terminology, and AP/college-readiness rigor.';
}

function formatGeminiError(err: unknown): { status: number; code: string; error: string } {
  const message = err instanceof Error ? err.message : String(err);
  if (message.includes('API_KEY_INVALID') || message.includes('403') || message.includes('PERMISSION_DENIED')) {
    return {
      status: 403,
      code: 'API_KEY_INVALID',
      error: 'The configured Gemini API key was rejected. Please verify GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (message.includes('RESOURCE_EXHAUSTED') || message.includes('429')) {
    return {
      status: 429,
      code: 'RATE_LIMITED',
      error: 'Gemini API rate limit reached for now. Please wait a moment and try again.',
    };
  }
  if (message.includes('NOT_FOUND') || message.includes('404')) {
    return {
      status: 502,
      code: 'MODEL_UNAVAILABLE',
      error: 'The configured AI model is temporarily unavailable. Please try again shortly.',
    };
  }
  return {
    status: 502,
    code: 'AI_GENERATION_FAILED',
    error: 'Could not generate study content right now. Please retry in a moment.',
  };
}

async function generateWithRetry<T>(fn: () => Promise<T>, retries = 1): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    if (retries > 0) {
      await new Promise((r) => setTimeout(r, 600));
      return generateWithRetry(fn, retries - 1);
    }
    throw err;
  }
}

interface GroundedSource {
  title: string;
  uri: string;
}

function isSafeHttpUrl(uri: unknown): uri is string {
  return typeof uri === 'string' && /^https?:\/\//i.test(uri.trim());
}

function extractGroundingData(response: {
  candidates?: Array<{
    groundingMetadata?: {
      groundingChunks?: Array<{ web?: { uri?: string; title?: string } }>;
      webSearchQueries?: string[];
    };
  }>;
}): { sources: GroundedSource[]; searchQueries: string[] } {
  const metadata = response.candidates?.[0]?.groundingMetadata;
  const rawChunks = metadata?.groundingChunks ?? [];
  const seen = new Set<string>();
  const sources: GroundedSource[] = [];

  for (const chunk of rawChunks) {
    const uri = chunk.web?.uri?.trim();
    if (!uri || !isSafeHttpUrl(uri) || seen.has(uri)) continue;
    seen.add(uri);
    sources.push({
      title: (chunk.web?.title || uri).trim().slice(0, 140),
      uri,
    });
  }

  const searchQueries = Array.isArray(metadata?.webSearchQueries)
    ? metadata.webSearchQueries.map(String).slice(0, 5)
    : [];

  return { sources: sources.slice(0, 6), searchQueries };
}

async function runSearchGrounding(
  ai: GoogleGenAI,
  query: string,
  contextNote?: string
): Promise<{ answer: string; sources: GroundedSource[]; searchQueries: string[] }> {
  const prompt = [
    contextNote ? `Context: ${contextNote}` : '',
    `Student search query: ${query}`,
    'Use Google Search to retrieve accurate, up-to-date facts suitable for an American High School student (Grades 10–12). Provide a concise, clear summary in 2-4 short paragraphs or bullet points, without claiming exact state standard codes.',
  ]
    .filter(Boolean)
    .join('\n');

  const response = await generateWithRetry(() =>
    ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        systemInstruction:
          'You are a factual high school study researcher. Use Google Search results to provide accurate, up-to-date educational facts in plain, readable text.',
        tools: [{ googleSearch: {} }],
      },
    })
  );

  const answer = (response.text ?? '').trim();
  const { sources, searchQueries } = extractGroundingData(response);
  return { answer, sources, searchQueries };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/status', (_req, res) => {
    const client = getGeminiClient();
    res.json({
      configured: Boolean(client),
      provider: 'gemini',
      model: MODEL_NAME,
    });
  });

  app.post('/api/search', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        code: 'AI_NOT_CONFIGURED',
        error:
          'Gemini AI is not configured yet. Add GEMINI_API_KEY in Settings > Secrets to use live Google Search grounding.',
      });
      return;
    }

    const rawQuery = typeof req.body?.query === 'string' ? req.body.query.trim() : '';
    if (!rawQuery || rawQuery.length > 400) {
      res.status(400).json({
        code: 'INVALID_INPUT',
        error: 'Please enter a search question (up to 400 characters).',
      });
      return;
    }

    const grade = req.body?.grade ? String(req.body.grade) : '';
    const subjectName = req.body?.subjectName ? String(req.body.subjectName) : '';
    const contextParts = [
      grade ? `High School Grade ${grade}` : '',
      subjectName ? `Subject: ${subjectName}` : '',
    ].filter(Boolean);

    try {
      const grounded = await runSearchGrounding(
        ai,
        rawQuery,
        contextParts.length > 0 ? contextParts.join(' · ') : undefined
      );
      res.json({
        query: rawQuery,
        answer: grounded.answer || 'No grounded summary was returned for that query.',
        sources: grounded.sources,
        searchQueries: grounded.searchQueries,
        createdAt: new Date().toISOString(),
      });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ code: formatted.code, error: formatted.error });
    }
  });

  app.post('/api/study', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        code: 'AI_NOT_CONFIGURED',
        error:
          'Gemini AI is not configured yet. Add GEMINI_API_KEY in your environment or Settings > Secrets to generate custom study guides—or explore the built-in sample lessons in the meantime.',
      });
      return;
    }

    const {
      subjectId,
      subjectName,
      grade,
      topic,
      difficulty,
      followUpQuestion,
      useSearchGrounding,
    } = req.body ?? {};
    if (!subjectName || !grade || !topic) {
      res.status(400).json({ code: 'INVALID_INPUT', error: 'Subject, grade, and topic are required.' });
      return;
    }

    let groundedSources: GroundedSource[] = [];
    let groundedNotes = '';
    if (useSearchGrounding) {
      try {
        const grounded = await runSearchGrounding(
          ai,
          `${topic} (${subjectName})`,
          `High School Grade ${grade}`
        );
        groundedSources = grounded.sources;
        if (grounded.answer) {
          groundedNotes = `Incorporate these up-to-date Google Search verified facts where helpful:\n${grounded.answer}`;
        }
      } catch {
        // Proceed cleanly with standard generation if grounding step fails transiently
      }
    }

    const prompt = [
      `Create an original, supportive American High School (Grades 10–12) study guide for "${topic}" in ${subjectName}.`,
      `Target student level: ${gradeBandDescriptor(String(grade))}`,
      `Requested difficulty: ${difficulty || 'standard'}.`,
      followUpQuestion
        ? `Also directly answer this student question within the explanation and check question: "${followUpQuestion}".`
        : '',
      groundedNotes,
      'Do NOT claim that this matches a specific state standard (e.g., do not cite TEKS, SOL, or exact state standard codes).',
      'Break challenging ideas into 3 to 5 clear sequential steps, include a worked example with step-by-step reasoning, 3-5 key vocabulary terms, a common misconception correction, and a quick self-check question.',
    ]
      .filter(Boolean)
      .join('\n');

    try {
      const response = await generateWithRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: prompt,
          config: {
            systemInstruction:
              'You are a patient, accurate American High School tutor. Return only valid JSON matching the requested schema. Keep explanations concise, encouraging, and free of markdown clutter.',
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                overview: { type: Type.STRING },
                whyItMatters: { type: Type.STRING },
                steps: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      stepNumber: { type: Type.INTEGER },
                      heading: { type: Type.STRING },
                      explanation: { type: Type.STRING },
                      example: { type: Type.STRING },
                    },
                    required: ['stepNumber', 'heading', 'explanation'],
                  },
                },
                workedExample: {
                  type: Type.OBJECT,
                  properties: {
                    prompt: { type: Type.STRING },
                    solutionSteps: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                    takeaway: { type: Type.STRING },
                  },
                  required: ['prompt', 'solutionSteps', 'takeaway'],
                },
                vocabulary: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      term: { type: Type.STRING },
                      definition: { type: Type.STRING },
                    },
                    required: ['term', 'definition'],
                  },
                },
                commonMisconception: {
                  type: Type.OBJECT,
                  properties: {
                    myth: { type: Type.STRING },
                    reality: { type: Type.STRING },
                  },
                  required: ['myth', 'reality'],
                },
                checkQuestion: {
                  type: Type.OBJECT,
                  properties: {
                    prompt: { type: Type.STRING },
                    answer: { type: Type.STRING },
                  },
                  required: ['prompt', 'answer'],
                },
              },
              required: [
                'overview',
                'whyItMatters',
                'steps',
                'workedExample',
                'vocabulary',
                'commonMisconception',
                'checkQuestion',
              ],
            },
          },
        })
      );

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json({
        id: `study-${Date.now()}`,
        subjectId: subjectId || 'biology',
        grade: String(grade),
        topic: String(topic),
        difficulty: difficulty || 'standard',
        ...parsed,
        sources: groundedSources.length > 0 ? groundedSources : undefined,
        createdAt: new Date().toISOString(),
        source: 'gemini',
      });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ code: formatted.code, error: formatted.error });
    }
  });

  app.post('/api/quiz', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        code: 'AI_NOT_CONFIGURED',
        error:
          'Gemini AI is not configured yet. Add GEMINI_API_KEY in your environment or Settings > Secrets to generate new quizzes—or practice with the built-in sample quiz.',
      });
      return;
    }

    const {
      subjectId,
      subjectName,
      grade,
      topic,
      difficulty,
      questionCount,
      useSearchGrounding,
    } = req.body ?? {};
    const count = Math.max(3, Math.min(12, Number(questionCount || 5)));

    if (!subjectName || !grade || !topic) {
      res.status(400).json({ code: 'INVALID_INPUT', error: 'Subject, grade, and topic are required.' });
      return;
    }

    let groundedSources: GroundedSource[] = [];
    let groundedNotes = '';
    if (useSearchGrounding) {
      try {
        const grounded = await runSearchGrounding(
          ai,
          `${topic} (${subjectName})`,
          `High School Grade ${grade}`
        );
        groundedSources = grounded.sources;
        if (grounded.answer) {
          groundedNotes = `Use these up-to-date Google Search verified facts for accuracy where relevant:\n${grounded.answer}`;
        }
      } catch {
        // Proceed with standard generation if grounding fails transiently
      }
    }

    const prompt = [
      `Create an original ${count}-question interactive quiz on "${topic}" for ${subjectName}.`,
      `Target student level: ${gradeBandDescriptor(String(grade))}`,
      `Difficulty level: ${difficulty || 'standard'}.`,
      groundedNotes,
      'Include a balanced mix of "multiple-choice" (about 70%, each with exactly 4 distinct answer choices and correctAnswer matching one choice verbatim) and "short-answer" (about 30%, with concise correctAnswer, 2-3 acceptedAnswers, and 2-3 essential keywords for automatic checking).',
      'Every question must include a clear, encouraging explanation of why the correct answer works.',
      'Do NOT claim exact alignment to any specific state standard.',
    ]
      .filter(Boolean)
      .join('\n');

    try {
      const response = await generateWithRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: prompt,
          config: {
            systemInstruction:
              'You are an American High School assessment designer. Return only valid JSON matching the schema. Ensure multiple-choice correctAnswer matches one of the 4 choices exactly.',
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                questions: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      id: { type: Type.STRING },
                      type: { type: Type.STRING },
                      prompt: { type: Type.STRING },
                      choices: {
                        type: Type.ARRAY,
                        items: { type: Type.STRING },
                      },
                      correctAnswer: { type: Type.STRING },
                      acceptedAnswers: {
                        type: Type.ARRAY,
                        items: { type: Type.STRING },
                      },
                      keywords: {
                        type: Type.ARRAY,
                        items: { type: Type.STRING },
                      },
                      explanation: { type: Type.STRING },
                      hint: { type: Type.STRING },
                    },
                    required: ['id', 'type', 'prompt', 'correctAnswer', 'explanation'],
                  },
                },
              },
              required: ['questions'],
            },
          },
        })
      );

      const parsed = JSON.parse((response.text ?? '{"questions":[]}').trim()) as {
        questions?: Array<Record<string, unknown>>;
      };

      const normalizedQuestions = (parsed.questions || []).map((q, idx) => {
        const isShort = q.type === 'short-answer';
        const choices = Array.isArray(q.choices) && q.choices.length >= 2 ? q.choices.map(String) : undefined;
        return {
          id: `gq-${Date.now()}-${idx + 1}`,
          type: isShort || !choices ? 'short-answer' : 'multiple-choice',
          prompt: String(q.prompt || ''),
          choices: isShort ? undefined : choices,
          correctAnswer: String(q.correctAnswer || ''),
          acceptedAnswers: Array.isArray(q.acceptedAnswers) ? q.acceptedAnswers.map(String) : undefined,
          keywords: Array.isArray(q.keywords) ? q.keywords.map(String) : undefined,
          explanation: String(q.explanation || 'Review the core concept for this topic.'),
          hint: q.hint ? String(q.hint) : undefined,
        };
      });

      res.json({
        id: `quiz-${Date.now()}`,
        subjectId: subjectId || 'biology',
        grade: String(grade),
        topic: String(topic),
        difficulty: difficulty || 'standard',
        questions: normalizedQuestions,
        sources: groundedSources.length > 0 ? groundedSources : undefined,
        createdAt: new Date().toISOString(),
        source: 'gemini',
      });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ code: formatted.code, error: formatted.error });
    }
  });

  app.post('/api/worksheet', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        code: 'AI_NOT_CONFIGURED',
        error:
          'Gemini AI is not configured yet. Add GEMINI_API_KEY in your environment or Settings > Secrets to generate custom worksheets—or try our built-in Biology worksheet right now.',
      });
      return;
    }

    const {
      subjectId,
      subjectName,
      grade,
      topic,
      difficulty,
      questionCount,
      focusStyle,
      useSearchGrounding,
    } = req.body ?? {};
    const totalCount = Math.max(4, Math.min(16, Number(questionCount || 8)));

    if (!subjectName || !grade || !topic) {
      res.status(400).json({ code: 'INVALID_INPUT', error: 'Subject, grade, and topic are required.' });
      return;
    }

    let groundedSources: GroundedSource[] = [];
    let groundedNotes = '';
    if (useSearchGrounding) {
      try {
        const grounded = await runSearchGrounding(
          ai,
          `${topic} (${subjectName})`,
          `High School Grade ${grade}`
        );
        groundedSources = grounded.sources;
        if (grounded.answer) {
          groundedNotes = `Incorporate these up-to-date Google Search verified facts where relevant:\n${grounded.answer}`;
        }
      } catch {
        // Proceed with standard generation if grounding fails transiently
      }
    }

    const isBiology = subjectId === 'biology' || /biology/i.test(String(subjectName));

    const biologyGuidance = isBiology
      ? 'This is a HIGH SCHOOL BIOLOGY worksheet: you MUST include 1) a Vocabulary section with a wordBank, 2) a Diagram Interpretation / Labeling section (set diagramKey to "eukaryotic-cell" if the topic relates to cells, membranes, cell transport, or organelles, otherwise "none" and include clear descriptive diagramCaption text describing what the student observes), 3) a Multiple Choice section, and 4) a Short Answer analysis section.'
      : 'Organize the worksheet into 2 to 4 clear sections mixing appropriate question types ("vocabulary", "multiple-choice", "short-answer", and optionally "diagram-labeling" if visual interpretation fits). Set diagramKey to "none" unless it is specifically "eukaryotic-cell".';

    const prompt = [
      `Design a structured, printable-ready American High School (Grades 10–12) student worksheet on "${topic}" for ${subjectName}.`,
      `Target student level: ${gradeBandDescriptor(String(grade))}`,
      `Difficulty: ${difficulty || 'standard'}.`,
      `Total questions across all sections: approximately ${totalCount}. Number items sequentially from 1 to ${totalCount}.`,
      focusStyle ? `Student preference: ${focusStyle}.` : '',
      groundedNotes,
      biologyGuidance,
      'Do NOT claim exact alignment to any specific state standard.',
      'Provide complete answers and concise explanations for every item.',
    ]
      .filter(Boolean)
      .join('\n');

    try {
      const response = await generateWithRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: prompt,
          config: {
            systemInstruction:
              'You are an experienced American High School curriculum writer. Return only valid JSON matching the worksheet schema.',
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                estimatedMinutes: { type: Type.INTEGER },
                learningObjective: { type: Type.STRING },
                sections: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      id: { type: Type.STRING },
                      title: { type: Type.STRING },
                      instructions: { type: Type.STRING },
                      type: { type: Type.STRING },
                      diagramKey: { type: Type.STRING },
                      diagramCaption: { type: Type.STRING },
                      items: {
                        type: Type.ARRAY,
                        items: {
                          type: Type.OBJECT,
                          properties: {
                            id: { type: Type.STRING },
                            number: { type: Type.INTEGER },
                            type: { type: Type.STRING },
                            prompt: { type: Type.STRING },
                            wordBank: {
                              type: Type.ARRAY,
                              items: { type: Type.STRING },
                            },
                            choices: {
                              type: Type.ARRAY,
                              items: { type: Type.STRING },
                            },
                            answer: { type: Type.STRING },
                            explanation: { type: Type.STRING },
                          },
                          required: ['id', 'number', 'type', 'prompt', 'answer', 'explanation'],
                        },
                      },
                    },
                    required: ['id', 'title', 'instructions', 'type', 'items'],
                  },
                },
              },
              required: ['title', 'estimatedMinutes', 'learningObjective', 'sections'],
            },
          },
        })
      );

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json({
        id: `ws-${Date.now()}`,
        subjectId: subjectId || 'biology',
        grade: String(grade),
        topic: String(topic),
        difficulty: difficulty || 'standard',
        ...parsed,
        sources: groundedSources.length > 0 ? groundedSources : undefined,
        createdAt: new Date().toISOString(),
        source: 'gemini',
      });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ code: formatted.code, error: formatted.error });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Joel's Study APP server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
