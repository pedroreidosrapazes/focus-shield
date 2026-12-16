export type AccessReason =
  | 'messages'
  | 'posting'
  | 'work_research'
  | 'controlled_leisure';

export interface AccessSession {
  id: string;
  reason: AccessReason;
  durationMinutes: number;
  startedAt: string;
  endedAt: string | null;
  completed: boolean;
}

export interface FocusTask {
  id: string;
  title: string;
  completed: boolean;
  createdAt: string;
}

export interface DailyMetrics {
  date: string;
  totalMinutesUsed: number;
  sessionsCount: number;
  blockedImpulsesCount: number;
}
