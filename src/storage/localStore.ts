import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  AccessReason,
  AccessSession,
  DailyMetrics,
  FocusTask,
} from '../types';

const STORAGE_KEYS = {
  TASKS: '@focus_shield/tasks',
  SESSIONS: '@focus_shield/sessions',
  IMPULSES: '@focus_shield/blocked_impulses',
} as const;

type ImpulseMap = Record<string, number>;

export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

async function readJson<T>(key: string, fallback: T): Promise<T> {
  try {
    const raw = await AsyncStorage.getItem(key);
    if (!raw) {
      return fallback;
    }
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

async function writeJson<T>(key: string, value: T): Promise<void> {
  await AsyncStorage.setItem(key, JSON.stringify(value));
}

// ============================================================================
// Tarefas de foco (FocusTask)
// ============================================================================

export async function getAllTasks(): Promise<FocusTask[]> {
  return readJson<FocusTask[]>(STORAGE_KEYS.TASKS, []);
}

export async function getTodayTasks(
  date: Date = new Date()
): Promise<FocusTask[]> {
  const targetKey = getLocalDateKey(date);
  const allTasks = await getAllTasks();
  return allTasks.filter(
    (task) => getLocalDateKey(new Date(task.createdAt)) === targetKey
  );
}

export async function saveTask(title: string): Promise<FocusTask> {
  const trimmed = title.trim();
  if (!trimmed) {
    throw new Error('O título da tarefa não pode estar vazio.');
  }

  const newTask: FocusTask = {
    id: generateId(),
    title: trimmed,
    completed: false,
    createdAt: new Date().toISOString(),
  };

  const allTasks = await getAllTasks();
  await writeJson(STORAGE_KEYS.TASKS, [newTask, ...allTasks]);
  return newTask;
}

export async function toggleTask(taskId: string): Promise<FocusTask[]> {
  const allTasks = await getAllTasks();
  const updated = allTasks.map((task) =>
    task.id === taskId ? { ...task, completed: !task.completed } : task
  );
  await writeJson(STORAGE_KEYS.TASKS, updated);

  const todayKey = getLocalDateKey();
  return updated.filter(
    (task) => getLocalDateKey(new Date(task.createdAt)) === todayKey
  );
}

export async function deleteTask(taskId: string): Promise<FocusTask[]> {
  const allTasks = await getAllTasks();
  const updated = allTasks.filter((task) => task.id !== taskId);
  await writeJson(STORAGE_KEYS.TASKS, updated);

  const todayKey = getLocalDateKey();
  return updated.filter(
    (task) => getLocalDateKey(new Date(task.createdAt)) === todayKey
  );
}

// ============================================================================
// Sessões de acesso ao Instagram (AccessSession)
// ============================================================================

export async function getSessions(): Promise<AccessSession[]> {
  return readJson<AccessSession[]>(STORAGE_KEYS.SESSIONS, []);
}

export async function getActiveSession(): Promise<AccessSession | null> {
  const sessions = await getSessions();
  return sessions.find((s) => s.endedAt === null && !s.completed) ?? null;
}

export async function startAccessSession(
  reason: AccessReason,
  durationMinutes: number
): Promise<AccessSession> {
  const session: AccessSession = {
    id: generateId(),
    reason,
    durationMinutes,
    startedAt: new Date().toISOString(),
    endedAt: null,
    completed: false,
  };

  const sessions = await getSessions();
  await writeJson(STORAGE_KEYS.SESSIONS, [session, ...sessions]);
  return session;
}

export async function finishAccessSession(
  sessionId: string,
  completed: boolean,
  endedAt: string = new Date().toISOString()
): Promise<AccessSession | null> {
  const sessions = await getSessions();
  let updatedSession: AccessSession | null = null;

  const updatedList = sessions.map((session) => {
    if (session.id !== sessionId) {
      return session;
    }
    updatedSession = {
      ...session,
      endedAt,
      completed,
    };
    return updatedSession;
  });

  if (updatedSession) {
    await writeJson(STORAGE_KEYS.SESSIONS, updatedList);
  }
  return updatedSession;
}

export async function recordAccessSession(
  sessionData: Omit<AccessSession, 'id'>
): Promise<AccessSession> {
  const session: AccessSession = {
    id: generateId(),
    ...sessionData,
  };

  const sessions = await getSessions();
  await writeJson(STORAGE_KEYS.SESSIONS, [session, ...sessions]);
  return session;
}

// ============================================================================
// Impulsos bloqueados
// ============================================================================

export async function incrementBlockedImpulses(
  amount: number = 1,
  date: Date = new Date()
): Promise<number> {
  const dateKey = getLocalDateKey(date);
  const impulseMap = await readJson<ImpulseMap>(STORAGE_KEYS.IMPULSES, {});
  const nextCount = Math.max(0, (impulseMap[dateKey] ?? 0) + amount);
  impulseMap[dateKey] = nextCount;
  await writeJson(STORAGE_KEYS.IMPULSES, impulseMap);
  return nextCount;
}

export async function getBlockedImpulsesCount(
  date: Date = new Date()
): Promise<number> {
  const dateKey = getLocalDateKey(date);
  const impulseMap = await readJson<ImpulseMap>(STORAGE_KEYS.IMPULSES, {});
  return impulseMap[dateKey] ?? 0;
}

// ============================================================================
// Métricas consolidadas (dia atual e últimos 7 dias)
// ============================================================================

function getSessionDurationMinutes(session: AccessSession): number {
  if (session.endedAt) {
    const startMs = new Date(session.startedAt).getTime();
    const endMs = new Date(session.endedAt).getTime();
    const elapsedMinutes = Math.max(0, (endMs - startMs) / 60000);
    return Math.min(session.durationMinutes, elapsedMinutes);
  }

  return session.completed ? session.durationMinutes : 0;
}

function buildDailyMetrics(
  dateKey: string,
  sessions: AccessSession[],
  impulseMap: ImpulseMap
): DailyMetrics {
  const daySessions = sessions.filter(
    (session) => getLocalDateKey(new Date(session.startedAt)) === dateKey
  );

  const rawMinutes = daySessions.reduce(
    (sum, session) => sum + getSessionDurationMinutes(session),
    0
  );

  return {
    date: dateKey,
    totalMinutesUsed: Math.round(rawMinutes * 10) / 10,
    sessionsCount: daySessions.length,
    blockedImpulsesCount: impulseMap[dateKey] ?? 0,
  };
}

export async function getDailyMetrics(
  date: Date = new Date()
): Promise<DailyMetrics> {
  const [sessions, impulseMap] = await Promise.all([
    getSessions(),
    readJson<ImpulseMap>(STORAGE_KEYS.IMPULSES, {}),
  ]);

  return buildDailyMetrics(getLocalDateKey(date), sessions, impulseMap);
}

export async function getLast7DaysMetrics(
  referenceDate: Date = new Date()
): Promise<DailyMetrics[]> {
  const [sessions, impulseMap] = await Promise.all([
    getSessions(),
    readJson<ImpulseMap>(STORAGE_KEYS.IMPULSES, {}),
  ]);

  const results: DailyMetrics[] = [];
  for (let offset = 6; offset >= 0; offset -= 1) {
    const target = new Date(referenceDate);
    target.setDate(referenceDate.getDate() - offset);
    const dateKey = getLocalDateKey(target);
    results.push(buildDailyMetrics(dateKey, sessions, impulseMap));
  }

  return results;
}
