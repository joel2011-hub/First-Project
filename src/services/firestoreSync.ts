import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import {
  INITIAL_QUIZ_ATTEMPTS,
  INITIAL_RECENT_TOPICS,
  INITIAL_SAVED_WORKSHEETS,
  INITIAL_STUDY_PLAN,
  SUBJECTS,
} from '../data/curriculum';
import { db } from '../firebase';
import type {
  AccessMode,
  AccessSettings,
  ApprovedInvite,
  GradeLevel,
  QuizAttempt,
  RecentTopicEntry,
  SavedWorksheetRecord,
  StudyGuide,
  StudyPlanItem,
  SubjectId,
  UserProfile,
} from '../types';
import {
  ADMIN_EMAIL,
  clampText,
  emailToSafeId,
  handleFirestoreError,
  OperationType,
} from '../utils/firestoreErrors';
import { isValidGrade } from '../utils/studyLogic';

const VALID_SUBJECTS = new Set<SubjectId>(SUBJECTS.map((s) => s.id));

const DEFAULT_WELCOME_NOTE =
  "Sign in with your Google account to request access to Joel's High School study workspace (Grades 10–12).";

function sanitizeDocId(rawId: string, prefix: string): string {
  const cleaned = rawId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  return cleaned || `${prefix}_${Date.now()}`;
}

export async function fetchAccessSettings(): Promise<AccessSettings> {
  const path = 'settings/access';
  try {
    const snap = await getDoc(doc(db, 'settings', 'access'));
    if (snap.exists()) {
      const data = snap.data() as Partial<AccessSettings>;
      return {
        accessMode: data.accessMode === 'open' ? 'open' : 'approval',
        welcomeNote:
          typeof data.welcomeNote === 'string' && data.welcomeNote.trim()
            ? data.welcomeNote
            : DEFAULT_WELCOME_NOTE,
        updatedBy: String(data.updatedBy || ''),
      };
    }
    return {
      accessMode: 'approval',
      welcomeNote: DEFAULT_WELCOME_NOTE,
      updatedBy: '',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function ensureDefaultAccessSettings(adminUid: string): Promise<void> {
  const path = 'settings/access';
  try {
    const ref = doc(db, 'settings', 'access');
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        accessMode: 'approval',
        welcomeNote: DEFAULT_WELCOME_NOTE,
        updatedBy: sanitizeDocId(adminUid, 'admin'),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateAccessSettings(
  adminUid: string,
  accessMode: AccessMode,
  welcomeNote: string
): Promise<void> {
  const path = 'settings/access';
  try {
    const ref = doc(db, 'settings', 'access');
    const snap = await getDoc(ref);
    const cleanNote = clampText(welcomeNote, 240, DEFAULT_WELCOME_NOTE);
    if (!snap.exists()) {
      await setDoc(ref, {
        accessMode,
        welcomeNote: cleanNote,
        updatedBy: sanitizeDocId(adminUid, 'admin'),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        accessMode,
        welcomeNote: cleanNote,
        updatedBy: sanitizeDocId(adminUid, 'admin'),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

async function isEmailInvited(email: string): Promise<boolean> {
  if (!email) return false;
  const inviteId = emailToSafeId(email);
  const path = `invites/${inviteId}`;
  try {
    const snap = await getDoc(doc(db, 'invites', inviteId));
    return snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function ensureUserProfile(
  firebaseUser: User,
  preferredGrade: GradeLevel,
  preferredName?: string,
  reducedMotion = false
): Promise<UserProfile> {
  const uid = sanitizeDocId(firebaseUser.uid, 'user');
  const path = `users/${uid}`;
  const email = (firebaseUser.email || '').trim().slice(0, 128);
  const isOwnerAdmin = email === ADMIN_EMAIL && firebaseUser.emailVerified;

  try {
    const userRef = doc(db, 'users', uid);
    const snap = await getDoc(userRef);

    if (isOwnerAdmin) {
      await ensureDefaultAccessSettings(uid);
    }

    if (!snap.exists()) {
      let autoActive = isOwnerAdmin;
      if (!autoActive && email) {
        const [settings, invited] = await Promise.all([
          fetchAccessSettings(),
          isEmailInvited(email),
        ]);
        autoActive = settings.accessMode === 'open' || invited;
      }

      const safeGrade: GradeLevel = isValidGrade(preferredGrade) ? preferredGrade : '10';
      const fallbackName = email.split('@')[0] || 'Student';
      const displayName = clampText(
        preferredName || firebaseUser.displayName || fallbackName,
        80,
        'Student'
      );

      const newProfile: UserProfile = {
        uid,
        email,
        displayName,
        grade: safeGrade,
        reducedMotion: Boolean(reducedMotion),
        role: isOwnerAdmin ? 'admin' : 'student',
        status: autoActive ? 'active' : 'pending',
      };

      await setDoc(userRef, {
        ...newProfile,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      return newProfile;
    }

    const existing = snap.data() as UserProfile;
    if (!isOwnerAdmin && existing.status === 'pending' && email) {
      const [settings, invited] = await Promise.all([
        fetchAccessSettings(),
        isEmailInvited(email),
      ]);
      if (settings.accessMode === 'open' || invited) {
        await updateDoc(userRef, {
          status: 'active',
          updatedAt: serverTimestamp(),
        });
        return { ...existing, status: 'active' };
      }
    }

    return existing;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function refreshPendingActivation(profile: UserProfile): Promise<boolean> {
  if (profile.status !== 'pending' || !profile.email) return profile.status === 'active';
  const path = `users/${profile.uid}`;
  try {
    const [settings, invited] = await Promise.all([
      fetchAccessSettings(),
      isEmailInvited(profile.email),
    ]);
    if (settings.accessMode === 'open' || invited) {
      await updateDoc(doc(db, 'users', profile.uid), {
        status: 'active',
        updatedAt: serverTimestamp(),
      });
      return true;
    }
    return false;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeUserProfile(
  uid: string,
  onData: (profile: UserProfile | null) => void
): Unsubscribe {
  const path = `users/${uid}`;
  return onSnapshot(
    doc(db, 'users', uid),
    (snapshot) => {
      if (!snapshot.exists()) {
        onData(null);
        return;
      }
      onData(snapshot.data() as UserProfile);
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

export async function updateUserPreferences(
  uid: string,
  updates: Partial<Pick<UserProfile, 'displayName' | 'grade' | 'reducedMotion'>>
): Promise<void> {
  const path = `users/${uid}`;
  const payload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (updates.displayName !== undefined) {
    payload.displayName = clampText(updates.displayName, 80, 'Student');
  }
  if (updates.grade !== undefined && isValidGrade(updates.grade)) {
    payload.grade = updates.grade;
  }
  if (updates.reducedMotion !== undefined) {
    payload.reducedMotion = Boolean(updates.reducedMotion);
  }

  try {
    await updateDoc(doc(db, 'users', uid), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// --- Admin Access Control Helpers ---
export function subscribeAllUsers(onData: (users: UserProfile[]) => void): Unsubscribe {
  const path = 'users';
  return onSnapshot(
    collection(db, 'users'),
    (snapshot) => {
      const list = snapshot.docs.map((d) => d.data() as UserProfile);
      list.sort((a, b) => {
        if (a.role === 'admin' && b.role !== 'admin') return -1;
        if (b.role === 'admin' && a.role !== 'admin') return 1;
        if (a.status === 'pending' && b.status !== 'pending') return -1;
        if (b.status === 'pending' && a.status !== 'pending') return 1;
        return a.displayName.localeCompare(b.displayName);
      });
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function updateUserAccessStatus(
  targetUid: string,
  status: 'active' | 'pending' | 'revoked'
): Promise<void> {
  const path = `users/${targetUid}`;
  try {
    await updateDoc(doc(db, 'users', targetUid), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeInvites(onData: (invites: ApprovedInvite[]) => void): Unsubscribe {
  const path = 'invites';
  return onSnapshot(
    collection(db, 'invites'),
    (snapshot) => {
      const list = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<ApprovedInvite, 'id'>),
      }));
      list.sort((a, b) => a.email.localeCompare(b.email));
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function addApprovedInvite(
  adminUid: string,
  rawEmail: string,
  note = ''
): Promise<void> {
  const normalizedEmail = rawEmail.trim().toLowerCase().slice(0, 128);
  const inviteId = emailToSafeId(normalizedEmail);
  const path = `invites/${inviteId}`;
  try {
    await setDoc(doc(db, 'invites', inviteId), {
      email: normalizedEmail,
      note: clampText(note, 120, 'Pre-approved student'),
      invitedBy: sanitizeDocId(adminUid, 'admin'),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeApprovedInvite(inviteId: string): Promise<void> {
  const path = `invites/${inviteId}`;
  try {
    await deleteDoc(doc(db, 'invites', inviteId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Per-User Study Data Sync ---
export interface LoadedUserStudyData {
  studyPlan: StudyPlanItem[];
  recentTopics: RecentTopicEntry[];
  quizAttempts: QuizAttempt[];
  savedWorksheets: SavedWorksheetRecord[];
  savedGuides: StudyGuide[];
}

export async function loadUserStudyData(uid: string): Promise<LoadedUserStudyData> {
  const workspacePath = `users/${uid}/workspace/state`;
  const quizzesPath = `users/${uid}/quizAttempts`;
  const worksheetsPath = `users/${uid}/worksheets`;
  const guidesPath = `users/${uid}/studyGuides`;

  let studyPlan = INITIAL_STUDY_PLAN;
  let recentTopics = INITIAL_RECENT_TOPICS;

  try {
    const wsSnap = await getDoc(doc(db, 'users', uid, 'workspace', 'state'));
    if (wsSnap.exists()) {
      const data = wsSnap.data() as {
        studyPlan?: StudyPlanItem[];
        recentTopics?: RecentTopicEntry[];
      };
      if (Array.isArray(data.studyPlan)) {
        const filtered = data.studyPlan.filter((item) => VALID_SUBJECTS.has(item.subjectId));
        studyPlan = filtered.length > 0 ? filtered : INITIAL_STUDY_PLAN;
      }
      if (Array.isArray(data.recentTopics)) {
        recentTopics = data.recentTopics.filter((item) => VALID_SUBJECTS.has(item.subjectId));
      }
    } else {
      await setDoc(doc(db, 'users', uid, 'workspace', 'state'), {
        userId: uid,
        studyPlan: INITIAL_STUDY_PLAN.slice(0, 20),
        recentTopics: INITIAL_RECENT_TOPICS.slice(0, 12),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, workspacePath);
  }

  let quizAttempts: QuizAttempt[] = [];
  try {
    const q = query(
      collection(db, 'users', uid, 'quizAttempts'),
      where('userId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(25)
    );
    const snap = await getDocs(q);
    quizAttempts = snap.docs
      .map((d) => d.data() as QuizAttempt)
      .filter((item) => VALID_SUBJECTS.has(item.subjectId));
    if (quizAttempts.length === 0) {
      quizAttempts = INITIAL_QUIZ_ATTEMPTS;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, quizzesPath);
  }

  let savedWorksheets: SavedWorksheetRecord[] = [];
  try {
    const q = query(
      collection(db, 'users', uid, 'worksheets'),
      where('userId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(25)
    );
    const snap = await getDocs(q);
    savedWorksheets = snap.docs
      .map((d) => d.data() as SavedWorksheetRecord)
      .filter((item) => VALID_SUBJECTS.has(item.worksheet?.subjectId));
    if (savedWorksheets.length === 0) {
      savedWorksheets = INITIAL_SAVED_WORKSHEETS;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, worksheetsPath);
  }

  let savedGuides: StudyGuide[] = [];
  try {
    const q = query(
      collection(db, 'users', uid, 'studyGuides'),
      where('userId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(15)
    );
    const snap = await getDocs(q);
    savedGuides = snap.docs
      .map((d) => (d.data() as { guide: StudyGuide }).guide)
      .filter((item) => item && VALID_SUBJECTS.has(item.subjectId));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, guidesPath);
  }

  return {
    studyPlan,
    recentTopics,
    quizAttempts,
    savedWorksheets,
    savedGuides,
  };
}

export async function saveWorkspaceState(
  uid: string,
  studyPlan: StudyPlanItem[],
  recentTopics: RecentTopicEntry[]
): Promise<void> {
  const path = `users/${uid}/workspace/state`;
  try {
    await setDoc(doc(db, 'users', uid, 'workspace', 'state'), {
      userId: uid,
      studyPlan: studyPlan.slice(0, 20),
      recentTopics: recentTopics.slice(0, 12),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveUserQuizAttempt(uid: string, attempt: QuizAttempt): Promise<void> {
  const id = sanitizeDocId(attempt.id, 'attempt');
  const path = `users/${uid}/quizAttempts/${id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'quizAttempts', id), {
      id,
      userId: uid,
      quizId: clampText(attempt.quizId, 128, id),
      subjectId: attempt.subjectId,
      grade: isValidGrade(attempt.grade) ? attempt.grade : '10',
      topic: clampText(attempt.topic, 160, 'High School Review'),
      difficulty: attempt.difficulty,
      score: Math.max(0, Math.min(100, Math.round(attempt.score))),
      correctCount: Math.max(0, attempt.correctCount),
      totalCount: Math.max(1, Math.min(25, attempt.totalCount)),
      answers: attempt.answers || {},
      missedQuestions: (attempt.missedQuestions || []).slice(0, 25),
      questions: (attempt.questions || []).slice(0, 25),
      completedAt: clampText(attempt.completedAt, 64, new Date().toISOString()),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function saveUserWorksheet(
  uid: string,
  record: SavedWorksheetRecord
): Promise<void> {
  const id = sanitizeDocId(record.id, 'ws');
  const path = `users/${uid}/worksheets/${id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'worksheets', id), {
      id,
      userId: uid,
      worksheet: record.worksheet,
      userResponses: record.userResponses || {},
      savedAt: clampText(record.savedAt, 64, new Date().toISOString()),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function saveUserStudyGuide(uid: string, guide: StudyGuide): Promise<void> {
  const id = sanitizeDocId(guide.id, 'guide');
  const path = `users/${uid}/studyGuides/${id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'studyGuides', id), {
      id,
      userId: uid,
      subjectId: guide.subjectId,
      grade: isValidGrade(guide.grade) ? guide.grade : '10',
      topic: clampText(guide.topic, 160, 'High School Concept'),
      difficulty: guide.difficulty,
      guide,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function clearUserStudyHistory(
  uid: string,
  currentStudyPlan: StudyPlanItem[]
): Promise<void> {
  try {
    const [quizSnap, wsSnap, guideSnap] = await Promise.all([
      getDocs(query(collection(db, 'users', uid, 'quizAttempts'), where('userId', '==', uid))),
      getDocs(query(collection(db, 'users', uid, 'worksheets'), where('userId', '==', uid))),
      getDocs(query(collection(db, 'users', uid, 'studyGuides'), where('userId', '==', uid))),
    ]);

    await Promise.all([
      ...quizSnap.docs.map((d) => deleteDoc(d.ref)),
      ...wsSnap.docs.map((d) => deleteDoc(d.ref)),
      ...guideSnap.docs.map((d) => deleteDoc(d.ref)),
      saveWorkspaceState(uid, currentStudyPlan, []),
    ]);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `users/${uid}`);
  }
}
