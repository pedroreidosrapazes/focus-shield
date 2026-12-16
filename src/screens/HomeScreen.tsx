import React, { useCallback, useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';

import { ActiveWindowCard } from '../components/ActiveWindowCard';
import { FrictionModal } from '../components/FrictionModal';
import { PomodoroTimer } from '../components/PomodoroTimer';
import { StatsOverview } from '../components/StatsOverview';
import { scheduleWindowNotifications } from '../services/notifications';
import {
  deleteTask,
  getActiveSession,
  getDailyMetrics,
  getLocalDateKey,
  getTodayTasks,
  incrementBlockedImpulses,
  saveTask,
  startAccessSession,
  toggleTask,
} from '../storage/localStore';
import {
  AccessReason,
  AccessSession,
  DailyMetrics,
  FocusTask,
} from '../types';

const EMPTY_METRICS: DailyMetrics = {
  date: getLocalDateKey(),
  totalMinutesUsed: 0,
  sessionsCount: 0,
  blockedImpulsesCount: 0,
};

export function HomeScreen() {
  const [tasks, setTasks] = useState<FocusTask[]>([]);
  const [newTaskTitle, setNewTaskTitle] = useState<string>('');
  const [activeSession, setActiveSession] = useState<AccessSession | null>(
    null
  );
  const [dailyMetrics, setDailyMetrics] =
    useState<DailyMetrics>(EMPTY_METRICS);
  const [isFrictionOpen, setIsFrictionOpen] = useState<boolean>(false);

  const loadDashboardData = useCallback(async () => {
    const [todayTasks, currentSession, metrics] = await Promise.all([
      getTodayTasks(),
      getActiveSession(),
      getDailyMetrics(),
    ]);
    setTasks(todayTasks);
    setActiveSession(currentSession);
    setDailyMetrics(metrics);
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadDashboardData();
    }, [loadDashboardData])
  );

  const priorityTask = useMemo(
    () => tasks.find((task) => !task.completed) ?? null,
    [tasks]
  );

  const handleAddTask = async () => {
    const trimmed = newTaskTitle.trim();
    if (!trimmed) {
      return;
    }
    const created = await saveTask(trimmed);
    setTasks((prev) => [created, ...prev]);
    setNewTaskTitle('');
  };

  const handleToggleTask = async (taskId: string) => {
    const updated = await toggleTask(taskId);
    setTasks(updated);
  };

  const handleDeleteTask = async (taskId: string) => {
    const updated = await deleteTask(taskId);
    setTasks(updated);
  };

  const handleConfirmFriction = async (
    reason: AccessReason,
    durationMinutes: number
  ) => {
    setIsFrictionOpen(false);
    const session = await startAccessSession(reason, durationMinutes);
    await scheduleWindowNotifications(durationMinutes);
    setActiveSession(session);
    const metrics = await getDailyMetrics();
    setDailyMetrics(metrics);
  };

  const handleCancelFriction = async () => {
    setIsFrictionOpen(false);
    await incrementBlockedImpulses(1);
    const metrics = await getDailyMetrics();
    setDailyMetrics(metrics);
  };

  const handleManualImpulseBlock = async () => {
    await incrementBlockedImpulses(1);
    const metrics = await getDailyMetrics();
    setDailyMetrics(metrics);
  };

  const handleSessionEnded = async () => {
    setActiveSession(null);
    const metrics = await getDailyMetrics();
    setDailyMetrics(metrics);
  };

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {activeSession ? (
          <ActiveWindowCard
            session={activeSession}
            onSessionEnded={() => void handleSessionEnded()}
          />
        ) : (
          <View style={styles.shieldCard}>
            <View style={styles.shieldHeader}>
              <View style={styles.shieldIconWrap}>
                <Ionicons name="shield-checkmark" size={26} color="#38BDF8" />
              </View>
              <View style={styles.shieldTitleGroup}>
                <Text style={styles.shieldTitle}>Instagram Bloqueado</Text>
                <Text style={styles.shieldSubtitle}>
                  Passe pela pausa de 15s para liberar uma janela intencional.
                </Text>
              </View>
            </View>

            <Pressable
              onPress={() => setIsFrictionOpen(true)}
              style={({ pressed }) => [
                styles.unlockButton,
                pressed && styles.pressed,
              ]}
            >
              <Ionicons name="timer-outline" size={20} color="#0B0F19" />
              <Text style={styles.unlockButtonText}>
                Solicitar Acesso ao Instagram
              </Text>
            </Pressable>

            <Pressable
              onPress={() => void handleManualImpulseBlock()}
              style={({ pressed }) => [
                styles.impulseButton,
                pressed && styles.pressed,
              ]}
            >
              <Ionicons name="hand-left-outline" size={16} color="#34D399" />
              <Text style={styles.impulseButtonText}>
                Registrar impulso bloqueado (+1)
              </Text>
            </Pressable>
          </View>
        )}

        <StatsOverview metrics={dailyMetrics} />

        <PomodoroTimer activeTaskTitle={priorityTask?.title ?? null} />

        <View style={styles.tasksCard}>
          <Text style={styles.tasksHeaderTitle}>Tarefas Prioritárias de Hoje</Text>
          <View style={styles.inputRow}>
            <TextInput
              value={newTaskTitle}
              onChangeText={setNewTaskTitle}
              onSubmitEditing={() => void handleAddTask()}
              placeholder="Nova tarefa de foco..."
              placeholderTextColor="#64748B"
              returnKeyType="done"
              style={styles.taskInput}
            />
            <Pressable
              onPress={() => void handleAddTask()}
              style={({ pressed }) => [
                styles.addButton,
                pressed && styles.pressed,
              ]}
            >
              <Ionicons name="add" size={22} color="#0B0F19" />
            </Pressable>
          </View>

          {tasks.length === 0 ? (
            <Text style={styles.emptyTasks}>
              Adicione pelo menos 1 tarefa para aparecer na barreira de fricção.
            </Text>
          ) : (
            <View style={styles.tasksList}>
              {tasks.map((task) => (
                <View key={task.id} style={styles.taskRow}>
                  <Pressable
                    onPress={() => void handleToggleTask(task.id)}
                    style={styles.taskToggleArea}
                  >
                    <Ionicons
                      name={
                        task.completed
                          ? 'checkmark-circle'
                          : 'ellipse-outline'
                      }
                      size={22}
                      color={task.completed ? '#34D399' : '#64748B'}
                    />
                    <Text
                      style={[
                        styles.taskTitle,
                        task.completed && styles.taskTitleCompleted,
                      ]}
                    >
                      {task.title}
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => void handleDeleteTask(task.id)}
                    hitSlop={8}
                    style={styles.deleteButton}
                  >
                    <Ionicons name="trash-outline" size={18} color="#64748B" />
                  </Pressable>
                </View>
              ))}
            </View>
          )}
        </View>
      </ScrollView>

      <FrictionModal
        visible={isFrictionOpen}
        priorityTask={priorityTask}
        onConfirm={(reason, duration) =>
          void handleConfirmFriction(reason, duration)
        }
        onCancel={() => void handleCancelFriction()}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    backgroundColor: '#0B0F19',
  },
  container: {
    flex: 1,
    backgroundColor: '#0B0F19',
  },
  content: {
    padding: 16,
    paddingBottom: 32,
  },
  shieldCard: {
    backgroundColor: '#111827',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: '#1E293B',
    marginBottom: 16,
  },
  shieldHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 14,
  },
  shieldIconWrap: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#0F172A',
    borderWidth: 1,
    borderColor: '#38BDF8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  shieldTitleGroup: {
    flex: 1,
  },
  shieldTitle: {
    color: '#F8FAFC',
    fontSize: 17,
    fontWeight: '700',
    marginBottom: 2,
  },
  shieldSubtitle: {
    color: '#94A3B8',
    fontSize: 13,
    lineHeight: 18,
  },
  unlockButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#38BDF8',
    borderRadius: 12,
    paddingVertical: 14,
    marginBottom: 10,
  },
  unlockButtonText: {
    color: '#0B0F19',
    fontSize: 15,
    fontWeight: '800',
  },
  impulseButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#064E3B',
    borderRadius: 10,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: '#059669',
  },
  impulseButtonText: {
    color: '#A7F3D0',
    fontSize: 13,
    fontWeight: '700',
  },
  tasksCard: {
    backgroundColor: '#111827',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  tasksHeaderTitle: {
    color: '#F8FAFC',
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 12,
  },
  inputRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  taskInput: {
    flex: 1,
    backgroundColor: '#0B0F19',
    borderWidth: 1,
    borderColor: '#1E293B',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: '#F8FAFC',
    fontSize: 14,
  },
  addButton: {
    width: 44,
    borderRadius: 10,
    backgroundColor: '#38BDF8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTasks: {
    color: '#64748B',
    fontSize: 13,
    textAlign: 'center',
    paddingVertical: 12,
  },
  tasksList: {
    gap: 8,
  },
  taskRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0B0F19',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  taskToggleArea: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  taskTitle: {
    flex: 1,
    color: '#E2E8F0',
    fontSize: 14,
    fontWeight: '500',
  },
  taskTitleCompleted: {
    color: '#64748B',
    textDecorationLine: 'line-through',
  },
  deleteButton: {
    paddingLeft: 10,
  },
  pressed: {
    opacity: 0.8,
  },
});
