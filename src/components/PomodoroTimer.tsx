import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AppState,
  AppStateStatus,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const FOCUS_DURATION_SECONDS = 25 * 60;
const BREAK_DURATION_SECONDS = 5 * 60;

type PomodoroPhase = 'focus' | 'break';

export interface PomodoroTimerProps {
  activeTaskTitle?: string | null;
}

function formatTimer(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function PomodoroTimer({ activeTaskTitle }: PomodoroTimerProps) {
  const [phase, setPhase] = useState<PomodoroPhase>('focus');
  const [secondsLeft, setSecondsLeft] = useState<number>(FOCUS_DURATION_SECONDS);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [completedCycles, setCompletedCycles] = useState<number>(0);

  const endTimestampRef = useRef<number | null>(null);
  const phaseRef = useRef<PomodoroPhase>(phase);
  phaseRef.current = phase;

  const totalPhaseSeconds =
    phase === 'focus' ? FOCUS_DURATION_SECONDS : BREAK_DURATION_SECONDS;

  const completeCurrentPhase = useCallback(() => {
    endTimestampRef.current = null;
    setIsRunning(false);

    if (phaseRef.current === 'focus') {
      setCompletedCycles((prev) => prev + 1);
      setPhase('break');
      setSecondsLeft(BREAK_DURATION_SECONDS);
    } else {
      setPhase('focus');
      setSecondsLeft(FOCUS_DURATION_SECONDS);
    }
  }, []);

  useEffect(() => {
    if (!isRunning) {
      return;
    }

    if (endTimestampRef.current === null) {
      endTimestampRef.current = Date.now() + secondsLeft * 1000;
    }

    const syncTimer = () => {
      if (endTimestampRef.current === null) {
        return;
      }
      const remainingMs = Math.max(0, endTimestampRef.current - Date.now());
      const nextSeconds = Math.ceil(remainingMs / 1000);
      setSecondsLeft(nextSeconds);

      if (nextSeconds <= 0) {
        completeCurrentPhase();
      }
    };

    syncTimer();

    const intervalId = setInterval(syncTimer, 500);
    const subscription = AppState.addEventListener(
      'change',
      (state: AppStateStatus) => {
        if (state === 'active') {
          syncTimer();
        }
      }
    );

    return () => {
      clearInterval(intervalId);
      subscription.remove();
    };
  }, [isRunning, completeCurrentPhase]);

  const handleTogglePlay = () => {
    if (isRunning) {
      if (endTimestampRef.current !== null) {
        const remainingMs = Math.max(0, endTimestampRef.current - Date.now());
        setSecondsLeft(Math.ceil(remainingMs / 1000));
      }
      endTimestampRef.current = null;
      setIsRunning(false);
    } else {
      endTimestampRef.current = Date.now() + secondsLeft * 1000;
      setIsRunning(true);
    }
  };

  const handleReset = () => {
    endTimestampRef.current = null;
    setIsRunning(false);
    setSecondsLeft(
      phase === 'focus' ? FOCUS_DURATION_SECONDS : BREAK_DURATION_SECONDS
    );
  };

  const handleSwitchPhase = (nextPhase: PomodoroPhase) => {
    endTimestampRef.current = null;
    setIsRunning(false);
    setPhase(nextPhase);
    setSecondsLeft(
      nextPhase === 'focus' ? FOCUS_DURATION_SECONDS : BREAK_DURATION_SECONDS
    );
  };

  const progressRatio = Math.min(
    1,
    Math.max(0, (totalPhaseSeconds - secondsLeft) / totalPhaseSeconds)
  );

  const isFocus = phase === 'focus';

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.titleGroup}>
          <Ionicons
            name={isFocus ? 'flame-outline' : 'cafe-outline'}
            size={18}
            color={isFocus ? '#38BDF8' : '#34D399'}
          />
          <Text style={styles.cardTitle}>
            {isFocus ? 'Pomodoro — Foco Profundo' : 'Pomodoro — Pausa Curta'}
          </Text>
        </View>
        <Text style={styles.cycleBadge}>
          {completedCycles} {completedCycles === 1 ? 'ciclo' : 'ciclos'}
        </Text>
      </View>

      <View style={styles.phaseSwitcher}>
        <Pressable
          onPress={() => handleSwitchPhase('focus')}
          style={[styles.phaseTab, isFocus && styles.phaseTabActive]}
        >
          <Text
            style={[styles.phaseTabText, isFocus && styles.phaseTabTextActive]}
          >
            Foco (25 min)
          </Text>
        </Pressable>
        <Pressable
          onPress={() => handleSwitchPhase('break')}
          style={[styles.phaseTab, !isFocus && styles.phaseTabActiveBreak]}
        >
          <Text
            style={[
              styles.phaseTabText,
              !isFocus && styles.phaseTabTextActiveBreak,
            ]}
          >
            Pausa (5 min)
          </Text>
        </Pressable>
      </View>

      {activeTaskTitle ? (
        <View style={styles.activeTaskBanner}>
          <Text style={styles.activeTaskLabel}>Em foco:</Text>
          <Text style={styles.activeTaskText} numberOfLines={1}>
            {activeTaskTitle}
          </Text>
        </View>
      ) : null}

      <Text style={[styles.clock, !isFocus && styles.clockBreak]}>
        {formatTimer(secondsLeft)}
      </Text>

      <View style={styles.progressTrack}>
        <View
          style={[
            styles.progressFill,
            !isFocus && styles.progressFillBreak,
            { width: `${Math.round(progressRatio * 100)}%` },
          ]}
        />
      </View>

      <View style={styles.controlsRow}>
        <Pressable
          onPress={handleTogglePlay}
          style={({ pressed }) => [
            styles.primaryButton,
            !isFocus && styles.primaryButtonBreak,
            pressed && styles.pressed,
          ]}
        >
          <Ionicons
            name={isRunning ? 'pause' : 'play'}
            size={18}
            color="#0B0F19"
          />
          <Text style={styles.primaryButtonText}>
            {isRunning ? 'Pausar' : 'Iniciar'}
          </Text>
        </Pressable>

        <Pressable
          onPress={handleReset}
          style={({ pressed }) => [
            styles.resetButton,
            pressed && styles.pressed,
          ]}
        >
          <Ionicons name="refresh" size={18} color="#CBD5E1" />
          <Text style={styles.resetButtonText}>Reiniciar</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#111827',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#1E293B',
    marginBottom: 16,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  titleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cardTitle: {
    color: '#F8FAFC',
    fontSize: 15,
    fontWeight: '700',
  },
  cycleBadge: {
    color: '#94A3B8',
    fontSize: 12,
    fontWeight: '600',
    backgroundColor: '#0B0F19',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  phaseSwitcher: {
    flexDirection: 'row',
    backgroundColor: '#0B0F19',
    borderRadius: 10,
    padding: 4,
    gap: 6,
    marginBottom: 12,
  },
  phaseTab: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 8,
    alignItems: 'center',
  },
  phaseTabActive: {
    backgroundColor: '#1E293B',
  },
  phaseTabActiveBreak: {
    backgroundColor: '#064E3B',
  },
  phaseTabText: {
    color: '#64748B',
    fontSize: 12,
    fontWeight: '700',
  },
  phaseTabTextActive: {
    color: '#38BDF8',
  },
  phaseTabTextActiveBreak: {
    color: '#A7F3D0',
  },
  activeTaskBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#0F172A',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginBottom: 10,
  },
  activeTaskLabel: {
    color: '#38BDF8',
    fontSize: 12,
    fontWeight: '700',
  },
  activeTaskText: {
    color: '#E2E8F0',
    fontSize: 12,
    flex: 1,
  },
  clock: {
    color: '#F8FAFC',
    fontSize: 42,
    fontWeight: '800',
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
    marginBottom: 10,
  },
  clockBreak: {
    color: '#34D399',
  },
  progressTrack: {
    width: '100%',
    height: 5,
    borderRadius: 3,
    backgroundColor: '#1E293B',
    overflow: 'hidden',
    marginBottom: 14,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#38BDF8',
  },
  progressFillBreak: {
    backgroundColor: '#34D399',
  },
  controlsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  primaryButton: {
    flex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#38BDF8',
    borderRadius: 12,
    paddingVertical: 12,
  },
  primaryButtonBreak: {
    backgroundColor: '#34D399',
  },
  primaryButtonText: {
    color: '#0B0F19',
    fontSize: 14,
    fontWeight: '700',
  },
  resetButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#1E293B',
    borderRadius: 12,
    paddingVertical: 12,
  },
  resetButtonText: {
    color: '#CBD5E1',
    fontSize: 14,
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.8,
  },
});
