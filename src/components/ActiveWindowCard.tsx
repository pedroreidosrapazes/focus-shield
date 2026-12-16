import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AppState,
  AppStateStatus,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { cancelWindowNotifications } from '../services/notifications';
import { finishAccessSession } from '../storage/localStore';
import { AccessSession } from '../types';
import { ACCESS_REASON_LABELS } from './FrictionModal';

export interface ActiveWindowCardProps {
  session: AccessSession;
  onSessionEnded: (endedSession: AccessSession) => void;
}

function formatClock(totalSeconds: number): string {
  const safeSeconds = Math.max(0, totalSeconds);
  const mins = Math.floor(safeSeconds / 60);
  const secs = safeSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function ActiveWindowCard({
  session,
  onSessionEnded,
}: ActiveWindowCardProps) {
  const endTimestampMs = useMemo(
    () =>
      new Date(session.startedAt).getTime() +
      session.durationMinutes * 60 * 1000,
    [session.startedAt, session.durationMinutes]
  );

  const totalDurationSeconds = Math.max(1, session.durationMinutes * 60);

  const getRemainingSeconds = useCallback(() => {
    const remainingMs = Math.max(0, endTimestampMs - Date.now());
    return Math.ceil(remainingMs / 1000);
  }, [endTimestampMs]);

  const [secondsLeft, setSecondsLeft] = useState<number>(() =>
    getRemainingSeconds()
  );
  const [isEnding, setIsEnding] = useState<boolean>(false);

  const hasFinalizedRef = useRef<boolean>(false);
  const onSessionEndedRef = useRef(onSessionEnded);
  onSessionEndedRef.current = onSessionEnded;

  const finalizeSession = useCallback(
    async (completed: boolean, customEndIso?: string) => {
      if (hasFinalizedRef.current) {
        return;
      }
      hasFinalizedRef.current = true;
      setIsEnding(true);

      try {
        await cancelWindowNotifications();
        const updated = await finishAccessSession(
          session.id,
          completed,
          customEndIso
        );
        onSessionEndedRef.current(
          updated ?? {
            ...session,
            endedAt: customEndIso ?? new Date().toISOString(),
            completed,
          }
        );
      } finally {
        setIsEnding(false);
      }
    },
    [session]
  );

  useEffect(() => {
    hasFinalizedRef.current = false;

    const syncClock = () => {
      const next = getRemainingSeconds();
      setSecondsLeft(next);

      if (next <= 0 && !hasFinalizedRef.current) {
        const cappedEndIso = new Date(
          Math.min(Date.now(), endTimestampMs)
        ).toISOString();
        void finalizeSession(true, cappedEndIso);
      }
    };

    syncClock();

    const intervalId = setInterval(syncClock, 500);
    const appStateSubscription = AppState.addEventListener(
      'change',
      (nextState: AppStateStatus) => {
        if (nextState === 'active') {
          syncClock();
        }
      }
    );

    return () => {
      clearInterval(intervalId);
      appStateSubscription.remove();
    };
  }, [endTimestampMs, finalizeSession, getRemainingSeconds]);

  const remainingRatio = Math.min(
    1,
    Math.max(0, secondsLeft / totalDurationSeconds)
  );
  const isFinalMinute = secondsLeft > 0 && secondsLeft <= 60;

  return (
    <View style={styles.card}>
      <View style={styles.topRow}>
        <View
          style={[
            styles.statusBadge,
            isFinalMinute && styles.statusBadgeWarning,
          ]}
        >
          <Ionicons
            name={isFinalMinute ? 'warning-outline' : 'lock-open-outline'}
            size={15}
            color={isFinalMinute ? '#FBBF24' : '#34D399'}
          />
          <Text
            style={[
              styles.statusText,
              isFinalMinute && styles.statusTextWarning,
            ]}
          >
            {isFinalMinute ? 'Último minuto da janela' : 'Janela Liberada'}
          </Text>
        </View>
        <Text style={styles.durationMeta}>
          Limite: {session.durationMinutes} min
        </Text>
      </View>

      <Text
        style={[
          styles.timerText,
          isFinalMinute && styles.timerTextWarning,
        ]}
      >
        {formatClock(secondsLeft)}
      </Text>

      <View style={styles.progressTrack}>
        <View
          style={[
            styles.progressFill,
            isFinalMinute && styles.progressFillWarning,
            { width: `${Math.round(remainingRatio * 100)}%` },
          ]}
        />
      </View>

      <View style={styles.reasonPill}>
        <Ionicons name="pricetag-outline" size={14} color="#38BDF8" />
        <Text style={styles.reasonText}>
          Motivo: {ACCESS_REASON_LABELS[session.reason]}
        </Text>
      </View>

      <View style={styles.instructionsBox}>
        <Text style={styles.instructionsTitle}>
          Como acessar o Instagram agora (iOS):
        </Text>
        <Text style={styles.instructionStep}>
          1. Abra a Central de Controle e ative o Foco{' '}
          <Text style={styles.boldText}>"Acesso Liberado"</Text>.
        </Text>
        <Text style={styles.instructionStep}>
          2. Abra o aplicativo oficial do{' '}
          <Text style={styles.boldText}>Instagram</Text> normalmente.
        </Text>
        <Text style={styles.instructionStep}>
          3. Quando terminar ou ao fim do tempo, desative o Foco ou toque abaixo
          para registrar o tempo real usado.
        </Text>
      </View>

      <Pressable
        disabled={isEnding}
        onPress={() => void finalizeSession(false)}
        style={({ pressed }) => [
          styles.endButton,
          (pressed || isEnding) && styles.pressed,
        ]}
      >
        <Ionicons name="stop-circle-outline" size={18} color="#FCA5A5" />
        <Text style={styles.endButtonText}>
          {isEnding ? 'Salvando tempo...' : 'Encerrar janela antecipadamente'}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#111827',
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    borderColor: '#059669',
    marginBottom: 16,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#064E3B',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  statusBadgeWarning: {
    backgroundColor: '#78350F',
  },
  statusText: {
    color: '#A7F3D0',
    fontSize: 12,
    fontWeight: '700',
  },
  statusTextWarning: {
    color: '#FDE68A',
  },
  durationMeta: {
    color: '#94A3B8',
    fontSize: 12,
    fontWeight: '600',
  },
  timerText: {
    color: '#F8FAFC',
    fontSize: 48,
    fontWeight: '800',
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
    marginVertical: 4,
  },
  timerTextWarning: {
    color: '#FBBF24',
  },
  progressTrack: {
    width: '100%',
    height: 6,
    borderRadius: 3,
    backgroundColor: '#1E293B',
    overflow: 'hidden',
    marginBottom: 14,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#34D399',
  },
  progressFillWarning: {
    backgroundColor: '#F59E0B',
  },
  reasonPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    gap: 6,
    backgroundColor: '#0F172A',
    borderWidth: 1,
    borderColor: '#1E293B',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginBottom: 14,
  },
  reasonText: {
    color: '#E2E8F0',
    fontSize: 13,
    fontWeight: '600',
  },
  instructionsBox: {
    backgroundColor: '#0B0F19',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#1E293B',
    gap: 6,
    marginBottom: 14,
  },
  instructionsTitle: {
    color: '#38BDF8',
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 2,
  },
  instructionStep: {
    color: '#CBD5E1',
    fontSize: 13,
    lineHeight: 19,
  },
  boldText: {
    color: '#F8FAFC',
    fontWeight: '700',
  },
  endButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#450A0A',
    borderRadius: 12,
    paddingVertical: 13,
    borderWidth: 1,
    borderColor: '#991B1B',
  },
  endButtonText: {
    color: '#FECACA',
    fontSize: 14,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.8,
  },
});
