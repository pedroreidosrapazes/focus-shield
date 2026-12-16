import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Modal,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { AccessReason, FocusTask } from '../types';

export const ACCESS_REASON_OPTIONS: ReadonlyArray<{
  value: AccessReason;
  label: string;
  description: string;
  icon: keyof typeof Ionicons.glyphMap;
}> = [
  {
    value: 'messages',
    label: 'Responder DMs',
    description: 'Mensagens diretas importantes ou pendentes',
    icon: 'chatbubble-ellipses-outline',
  },
  {
    value: 'posting',
    label: 'Postar conteúdo',
    description: 'Publicar foto, story ou postagem planejada',
    icon: 'add-circle-outline',
  },
  {
    value: 'work_research',
    label: 'Trabalho / Pesquisa',
    description: 'Referências, contatos ou demandas profissionais',
    icon: 'briefcase-outline',
  },
  {
    value: 'controlled_leisure',
    label: 'Lazer controlado',
    description: 'Pausa intencional com tempo definido',
    icon: 'cafe-outline',
  },
];

export const ACCESS_REASON_LABELS: Record<AccessReason, string> = {
  messages: 'Responder DMs',
  posting: 'Postar conteúdo',
  work_research: 'Trabalho / Pesquisa',
  controlled_leisure: 'Lazer controlado',
};

const DURATION_OPTIONS = [5, 10, 15] as const;

const FOCUS_QUOTES = [
  'Cada segundo de pausa devolve o controle da sua atenção.',
  'O impulso dura segundos; o tempo perdido em Reels dura horas.',
  'Pergunte a si mesmo: isso aproxima ou afasta você da sua meta hoje?',
  'Use o aplicativo como ferramenta, não como piloto automático.',
];

export interface FrictionModalProps {
  visible: boolean;
  priorityTask?: FocusTask | null;
  countdownSeconds?: number;
  onConfirm: (reason: AccessReason, durationMinutes: number) => void;
  onCancel: () => void;
}

export function FrictionModal({
  visible,
  priorityTask = null,
  countdownSeconds = 15,
  onConfirm,
  onCancel,
}: FrictionModalProps) {
  const [secondsLeft, setSecondsLeft] = useState<number>(countdownSeconds);
  const [selectedReason, setSelectedReason] = useState<AccessReason | null>(
    null
  );
  const [selectedDuration, setSelectedDuration] = useState<number | null>(
    null
  );
  const [quoteIndex, setQuoteIndex] = useState<number>(0);

  const endTimeRef = useRef<number>(0);

  useEffect(() => {
    if (!visible) {
      return;
    }

    setSecondsLeft(countdownSeconds);
    setSelectedReason(null);
    setSelectedDuration(null);
    setQuoteIndex((prev) => (prev + 1) % FOCUS_QUOTES.length);

    endTimeRef.current = Date.now() + countdownSeconds * 1000;

    const intervalId = setInterval(() => {
      const remainingMs = Math.max(0, endTimeRef.current - Date.now());
      const remainingSec = Math.ceil(remainingMs / 1000);
      setSecondsLeft(remainingSec);

      if (remainingMs <= 0) {
        clearInterval(intervalId);
      }
    }, 200);

    return () => clearInterval(intervalId);
  }, [visible, countdownSeconds]);

  const progressRatio = useMemo(() => {
    if (countdownSeconds <= 0) {
      return 1;
    }
    return Math.min(
      1,
      Math.max(0, (countdownSeconds - secondsLeft) / countdownSeconds)
    );
  }, [countdownSeconds, secondsLeft]);

  const isCountdownComplete = secondsLeft === 0;
  const canConfirm =
    isCountdownComplete && selectedReason !== null && selectedDuration !== null;

  const confirmButtonLabel = !isCountdownComplete
    ? `Respire e aguarde ${secondsLeft}s...`
    : selectedReason === null || selectedDuration === null
      ? 'Selecione o motivo e a duração'
      : `Liberar janela de ${selectedDuration} min`;

  const handleConfirm = () => {
    if (!canConfirm || !selectedReason || !selectedDuration) {
      return;
    }
    onConfirm(selectedReason, selectedDuration);
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={onCancel}
    >
      <SafeAreaView style={styles.safeArea}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.header}>
            <View style={styles.shieldBadge}>
              <Ionicons name="shield-half" size={28} color="#38BDF8" />
            </View>
            <Text style={styles.title}>Pausa Consciente</Text>
            <Text style={styles.quote}>{FOCUS_QUOTES[quoteIndex]}</Text>
          </View>

          <View style={styles.countdownCard}>
            <Text style={styles.countdownLabel}>
              {isCountdownComplete
                ? 'Tempo de reflexão concluído'
                : 'Barreira anti-impulso ativa'}
            </Text>
            <Text
              style={[
                styles.countdownValue,
                isCountdownComplete && styles.countdownValueDone,
              ]}
            >
              {secondsLeft}s
            </Text>
            <View style={styles.progressTrack}>
              <View
                style={[
                  styles.progressFill,
                  { width: `${Math.round(progressRatio * 100)}%` },
                ]}
              />
            </View>
          </View>

          <View style={styles.taskCard}>
            <View style={styles.taskHeader}>
              <Ionicons name="flag" size={16} color="#F59E0B" />
              <Text style={styles.taskHeaderText}>
                Sua tarefa prioritária agora
              </Text>
            </View>
            <Text style={styles.taskTitle}>
              {priorityTask
                ? priorityTask.title
                : 'Nenhuma tarefa pendente registrada hoje. Mantenha seu foco no que importa.'}
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              1. Por que você precisa abrir o Instagram?
            </Text>
            <View style={styles.reasonsList}>
              {ACCESS_REASON_OPTIONS.map((option) => {
                const isSelected = selectedReason === option.value;
                return (
                  <Pressable
                    key={option.value}
                    onPress={() => setSelectedReason(option.value)}
                    style={({ pressed }) => [
                      styles.reasonItem,
                      isSelected && styles.reasonItemSelected,
                      pressed && styles.pressed,
                    ]}
                  >
                    <Ionicons
                      name={option.icon}
                      size={22}
                      color={isSelected ? '#38BDF8' : '#94A3B8'}
                    />
                    <View style={styles.reasonTextGroup}>
                      <Text
                        style={[
                          styles.reasonLabel,
                          isSelected && styles.reasonLabelSelected,
                        ]}
                      >
                        {option.label}
                      </Text>
                      <Text style={styles.reasonDescription}>
                        {option.description}
                      </Text>
                    </View>
                    <Ionicons
                      name={
                        isSelected ? 'checkmark-circle' : 'ellipse-outline'
                      }
                      size={20}
                      color={isSelected ? '#38BDF8' : '#475569'}
                    />
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              2. Escolha o tempo limite da janela
            </Text>
            <View style={styles.durationRow}>
              {DURATION_OPTIONS.map((minutes) => {
                const isSelected = selectedDuration === minutes;
                return (
                  <Pressable
                    key={minutes}
                    onPress={() => setSelectedDuration(minutes)}
                    style={({ pressed }) => [
                      styles.durationChip,
                      isSelected && styles.durationChipSelected,
                      pressed && styles.pressed,
                    ]}
                  >
                    <Text
                      style={[
                        styles.durationText,
                        isSelected && styles.durationTextSelected,
                      ]}
                    >
                      {minutes} min
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={styles.actions}>
            <Pressable
              disabled={!canConfirm}
              onPress={handleConfirm}
              style={({ pressed }) => [
                styles.confirmButton,
                !canConfirm && styles.confirmButtonDisabled,
                pressed && canConfirm && styles.pressed,
              ]}
            >
              <Text
                style={[
                  styles.confirmButtonText,
                  !canConfirm && styles.confirmButtonTextDisabled,
                ]}
              >
                {confirmButtonLabel}
              </Text>
            </Pressable>

            <Pressable
              onPress={onCancel}
              style={({ pressed }) => [
                styles.cancelButton,
                pressed && styles.pressed,
              ]}
            >
              <Ionicons name="shield-checkmark" size={18} color="#34D399" />
              <Text style={styles.cancelButtonText}>
                Desistir e manter o foco
              </Text>
            </Pressable>
          </View>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#0B0F19',
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 36,
  },
  header: {
    alignItems: 'center',
    marginBottom: 20,
  },
  shieldBadge: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#1E293B',
    borderWidth: 1,
    borderColor: '#38BDF8',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  title: {
    color: '#F8FAFC',
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 6,
  },
  quote: {
    color: '#94A3B8',
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
  countdownCard: {
    backgroundColor: '#111827',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#1E293B',
    alignItems: 'center',
    marginBottom: 16,
  },
  countdownLabel: {
    color: '#94A3B8',
    fontSize: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 4,
  },
  countdownValue: {
    color: '#38BDF8',
    fontSize: 40,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
    marginBottom: 10,
  },
  countdownValueDone: {
    color: '#34D399',
  },
  progressTrack: {
    width: '100%',
    height: 6,
    borderRadius: 3,
    backgroundColor: '#1E293B',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#38BDF8',
  },
  taskCard: {
    backgroundColor: '#1E1B18',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#78350F',
    marginBottom: 20,
  },
  taskHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  taskHeaderText: {
    color: '#FBBF24',
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  taskTitle: {
    color: '#FEF3C7',
    fontSize: 15,
    fontWeight: '600',
    lineHeight: 21,
  },
  section: {
    marginBottom: 20,
  },
  sectionTitle: {
    color: '#E2E8F0',
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 10,
  },
  reasonsList: {
    gap: 8,
  },
  reasonItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#111827',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  reasonItemSelected: {
    borderColor: '#38BDF8',
    backgroundColor: '#0F172A',
  },
  reasonTextGroup: {
    flex: 1,
  },
  reasonLabel: {
    color: '#E2E8F0',
    fontSize: 14,
    fontWeight: '600',
  },
  reasonLabelSelected: {
    color: '#38BDF8',
  },
  reasonDescription: {
    color: '#94A3B8',
    fontSize: 12,
    marginTop: 2,
  },
  durationRow: {
    flexDirection: 'row',
    gap: 10,
  },
  durationChip: {
    flex: 1,
    backgroundColor: '#111827',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  durationChipSelected: {
    borderColor: '#38BDF8',
    backgroundColor: '#0F172A',
  },
  durationText: {
    color: '#CBD5E1',
    fontSize: 15,
    fontWeight: '700',
  },
  durationTextSelected: {
    color: '#38BDF8',
  },
  actions: {
    gap: 10,
    marginTop: 4,
  },
  confirmButton: {
    backgroundColor: '#38BDF8',
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
  },
  confirmButtonDisabled: {
    backgroundColor: '#1E293B',
  },
  confirmButtonText: {
    color: '#0B0F19',
    fontSize: 16,
    fontWeight: '700',
  },
  confirmButtonTextDisabled: {
    color: '#64748B',
  },
  cancelButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#064E3B',
    borderRadius: 14,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: '#059669',
  },
  cancelButtonText: {
    color: '#A7F3D0',
    fontSize: 15,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.8,
  },
});
