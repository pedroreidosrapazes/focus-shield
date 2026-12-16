import React, { useCallback, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';

import {
  ACCESS_REASON_LABELS,
  ACCESS_REASON_OPTIONS,
} from '../components/FrictionModal';
import { StatsOverview } from '../components/StatsOverview';
import {
  getDailyMetrics,
  getLast7DaysMetrics,
  getLocalDateKey,
  getSessions,
} from '../storage/localStore';
import { AccessReason, AccessSession, DailyMetrics } from '../types';

const EMPTY_METRICS: DailyMetrics = {
  date: getLocalDateKey(),
  totalMinutesUsed: 0,
  sessionsCount: 0,
  blockedImpulsesCount: 0,
};

function formatDayLabel(dateKey: string, isToday: boolean): string {
  const [, month, day] = dateKey.split('-');
  return isToday ? `${day}/${month} (Hoje)` : `${day}/${month}`;
}

function formatSessionTimestamp(iso: string): string {
  const date = new Date(iso);
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const hours = String(date.getHours()).padStart(2, '0');
  const mins = String(date.getMinutes()).padStart(2, '0');
  return `${day}/${month} às ${hours}:${mins}`;
}

function getActualMinutes(session: AccessSession): number {
  if (!session.endedAt) {
    return 0;
  }
  const diffMs =
    new Date(session.endedAt).getTime() - new Date(session.startedAt).getTime();
  const mins = Math.min(
    session.durationMinutes,
    Math.max(0, diffMs / 60000)
  );
  return Math.round(mins * 10) / 10;
}

export function HistoryScreen() {
  const [todayMetrics, setTodayMetrics] =
    useState<DailyMetrics>(EMPTY_METRICS);
  const [last7Days, setLast7Days] = useState<DailyMetrics[]>([]);
  const [sessions, setSessions] = useState<AccessSession[]>([]);

  const loadHistory = useCallback(async () => {
    const [today, week, allSessions] = await Promise.all([
      getDailyMetrics(),
      getLast7DaysMetrics(),
      getSessions(),
    ]);
    setTodayMetrics(today);
    setLast7Days(week);
    setSessions(allSessions);
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadHistory();
    }, [loadHistory])
  );

  const maxMinutesInWeek = useMemo(() => {
    const maxVal = Math.max(...last7Days.map((d) => d.totalMinutesUsed), 1);
    return maxVal;
  }, [last7Days]);

  const reasonStats = useMemo(() => {
    const counts: Record<AccessReason, { count: number; minutes: number }> = {
      messages: { count: 0, minutes: 0 },
      posting: { count: 0, minutes: 0 },
      work_research: { count: 0, minutes: 0 },
      controlled_leisure: { count: 0, minutes: 0 },
    };

    for (const session of sessions) {
      counts[session.reason].count += 1;
      counts[session.reason].minutes += getActualMinutes(session);
    }

    const totalCount = Math.max(sessions.length, 1);

    return ACCESS_REASON_OPTIONS.map((opt) => ({
      reason: opt.value,
      label: opt.label,
      icon: opt.icon,
      count: counts[opt.value].count,
      minutes: Math.round(counts[opt.value].minutes * 10) / 10,
      percent: Math.round((counts[opt.value].count / totalCount) * 100),
    }));
  }, [sessions]);

  const todayKey = getLocalDateKey();

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <StatsOverview metrics={todayMetrics} title="Resumo de Hoje" />

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Últimos 7 dias</Text>
        <Text style={styles.cardSubtitle}>
          Tempo diário no Instagram vs impulsos evitados
        </Text>
        <View style={styles.daysList}>
          {last7Days.map((day) => {
            const widthPercent = Math.round(
              (day.totalMinutesUsed / maxMinutesInWeek) * 100
            );
            const isToday = day.date === todayKey;

            return (
              <View key={day.date} style={styles.dayRow}>
                <View style={styles.dayTopRow}>
                  <Text
                    style={[styles.dayLabel, isToday && styles.dayLabelToday]}
                  >
                    {formatDayLabel(day.date, isToday)}
                  </Text>
                  <Text style={styles.dayValues}>
                    {day.totalMinutesUsed} min · {day.blockedImpulsesCount}{' '}
                    {day.blockedImpulsesCount === 1 ? 'impulso' : 'impulsos'}
                  </Text>
                </View>
                <View style={styles.barTrack}>
                  <View
                    style={[
                      styles.barFill,
                      { width: `${Math.max(widthPercent, day.totalMinutesUsed > 0 ? 4 : 0)}%` },
                    ]}
                  />
                </View>
              </View>
            );
          })}
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Distribuição por Motivo</Text>
        <View style={styles.reasonsList}>
          {reasonStats.map((item) => (
            <View key={item.reason} style={styles.reasonRow}>
              <View style={styles.reasonHeader}>
                <View style={styles.reasonNameWrap}>
                  <Ionicons name={item.icon} size={16} color="#38BDF8" />
                  <Text style={styles.reasonName}>{item.label}</Text>
                </View>
                <Text style={styles.reasonMeta}>
                  {item.count}x · {item.minutes} min ({item.percent}%)
                </Text>
              </View>
              <View style={styles.barTrack}>
                <View
                  style={[
                    styles.reasonBarFill,
                    { width: `${item.percent}%` },
                  ]}
                />
              </View>
            </View>
          ))}
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Janelas Recentes</Text>
        {sessions.length === 0 ? (
          <Text style={styles.emptyText}>
            Nenhuma janela de acesso registrada até o momento.
          </Text>
        ) : (
          <View style={styles.sessionsList}>
            {sessions.slice(0, 20).map((session) => {
              const actualMinutes = getActualMinutes(session);
              const statusLabel = !session.endedAt
                ? 'Em andamento'
                : session.completed
                  ? 'Tempo esgotado'
                  : 'Encerrada antes';

              return (
                <View key={session.id} style={styles.sessionRow}>
                  <View style={styles.sessionInfo}>
                    <Text style={styles.sessionReason}>
                      {ACCESS_REASON_LABELS[session.reason]}
                    </Text>
                    <Text style={styles.sessionDate}>
                      {formatSessionTimestamp(session.startedAt)}
                    </Text>
                  </View>
                  <View style={styles.sessionRight}>
                    <Text style={styles.sessionDuration}>
                      {session.endedAt
                        ? `${actualMinutes} / ${session.durationMinutes} min`
                        : `${session.durationMinutes} min`}
                    </Text>
                    <Text
                      style={[
                        styles.sessionStatus,
                        session.completed
                          ? styles.statusCompleted
                          : styles.statusEarly,
                      ]}
                    >
                      {statusLabel}
                    </Text>
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0B0F19',
  },
  content: {
    padding: 16,
    paddingBottom: 32,
  },
  card: {
    backgroundColor: '#111827',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#1E293B',
    marginBottom: 16,
  },
  cardTitle: {
    color: '#F8FAFC',
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 4,
  },
  cardSubtitle: {
    color: '#94A3B8',
    fontSize: 12,
    marginBottom: 12,
  },
  daysList: {
    gap: 10,
  },
  dayRow: {
    gap: 5,
  },
  dayTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  dayLabel: {
    color: '#CBD5E1',
    fontSize: 12,
    fontWeight: '600',
  },
  dayLabelToday: {
    color: '#38BDF8',
    fontWeight: '700',
  },
  dayValues: {
    color: '#94A3B8',
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  barTrack: {
    width: '100%',
    height: 7,
    borderRadius: 4,
    backgroundColor: '#1E293B',
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    backgroundColor: '#38BDF8',
    borderRadius: 4,
  },
  reasonsList: {
    gap: 12,
    marginTop: 8,
  },
  reasonRow: {
    gap: 6,
  },
  reasonHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  reasonNameWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  reasonName: {
    color: '#E2E8F0',
    fontSize: 13,
    fontWeight: '600',
  },
  reasonMeta: {
    color: '#94A3B8',
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  reasonBarFill: {
    height: '100%',
    backgroundColor: '#34D399',
    borderRadius: 4,
  },
  emptyText: {
    color: '#64748B',
    fontSize: 13,
    textAlign: 'center',
    paddingVertical: 14,
  },
  sessionsList: {
    gap: 8,
    marginTop: 8,
  },
  sessionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#0B0F19',
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  sessionInfo: {
    gap: 2,
  },
  sessionReason: {
    color: '#F8FAFC',
    fontSize: 14,
    fontWeight: '600',
  },
  sessionDate: {
    color: '#64748B',
    fontSize: 12,
  },
  sessionRight: {
    alignItems: 'flex-end',
    gap: 2,
  },
  sessionDuration: {
    color: '#38BDF8',
    fontSize: 13,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  sessionStatus: {
    fontSize: 11,
    fontWeight: '600',
  },
  statusCompleted: {
    color: '#FBBF24',
  },
  statusEarly: {
    color: '#34D399',
  },
});
