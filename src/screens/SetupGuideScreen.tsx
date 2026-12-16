import React, { useEffect, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';

import { requestNotificationPermissions } from '../services/notifications';

const CHECKLIST_STORAGE_KEY = '@focus_shield/setup_checklist';

interface SetupStep {
  id: string;
  badge: string;
  title: string;
  summary: string;
  instructions: string[];
}

const SETUP_STEPS: SetupStep[] = [
  {
    id: 'step_1_focus_mode',
    badge: 'Passo 1',
    title: 'Criar Modo de Foco "Acesso Liberado"',
    summary: 'Ajustes > Foco no iPhone 13',
    instructions: [
      'Abra Ajustes no iPhone e entre em Foco.',
      'Toque no botão "+" (no canto superior direito) e escolha Personalizado.',
      'Digite exatamente o nome: "Acesso Liberado" e confirme.',
      'Em Apps / Pessoas, garanta que Focus Shield e Instagram não estejam silenciados.',
    ],
  },
  {
    id: 'step_2_automation_block',
    badge: 'Passo 2',
    title: 'Automação 1: Bloqueio de Impulso',
    summary: 'App Atalhos > Automação > Quando Instagram abrir',
    instructions: [
      'Abra o app nativo Atalhos e acesse a aba Automação.',
      'Toque em "+" > escolha "App" > selecione "Instagram" > marque "Ao Abrir".',
      'Selecione "Executar Imediatamente" (desative "Notificar ao Executar").',
      'Adicione a ação "Obter Foco Atual".',
      'Adicione a condição "Se": Foco Atual NÃO for "Acesso Liberado".',
      'Dentro do "Se", adicione a ação "Abrir App" e selecione "Focus Shield".',
    ],
  },
  {
    id: 'step_3_automation_expel',
    badge: 'Passo 3',
    title: 'Automação 2: Expulsão por Tempo Esgotado',
    summary: 'App Atalhos > Automação > Quando Foco desativar',
    instructions: [
      'No app Atalhos > aba Automação, toque em "+" novamente.',
      'Role até os gatilhos de Foco e escolha "Acesso Liberado".',
      'Marque "Ao Desativar" e selecione "Executar Imediatamente".',
      'Adicione a ação "Abrir App" e selecione "Focus Shield".',
      'Pronto! Ao desativar o Foco (ou finalizar a janela), o iPhone fecha o Instagram na hora.',
    ],
  },
];

export function SetupGuideScreen() {
  const [completedSteps, setCompletedSteps] = useState<Record<string, boolean>>(
    {}
  );
  const [notificationGranted, setNotificationGranted] = useState<
    boolean | null
  >(null);

  useEffect(() => {
    const loadChecklist = async () => {
      try {
        const raw = await AsyncStorage.getItem(CHECKLIST_STORAGE_KEY);
        if (raw) {
          setCompletedSteps(JSON.parse(raw) as Record<string, boolean>);
        }
      } catch {
        // Ignora erro de leitura e inicia checklist vazio
      }
    };

    void loadChecklist();
  }, []);

  const toggleStep = async (stepId: string) => {
    const next = {
      ...completedSteps,
      [stepId]: !completedSteps[stepId],
    };
    setCompletedSteps(next);
    await AsyncStorage.setItem(CHECKLIST_STORAGE_KEY, JSON.stringify(next));
  };

  const handleRequestNotifications = async () => {
    const granted = await requestNotificationPermissions();
    setNotificationGranted(granted);
  };

  const completedCount = SETUP_STEPS.filter(
    (step) => completedSteps[step.id]
  ).length;
  const allDone = completedCount === SETUP_STEPS.length;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.progressCard}>
        <View style={styles.progressHeader}>
          <Ionicons
            name={allDone ? 'shield-checkmark' : 'construct-outline'}
            size={24}
            color={allDone ? '#34D399' : '#38BDF8'}
          />
          <View style={styles.progressTextGroup}>
            <Text style={styles.progressTitle}>
              Guardião Nativo do iPhone 13
            </Text>
            <Text style={styles.progressSubtitle}>
              {completedCount} de {SETUP_STEPS.length} configurações concluídas
            </Text>
          </View>
        </View>
        <View style={styles.progressTrack}>
          <View
            style={[
              styles.progressFill,
              allDone && styles.progressFillDone,
              {
                width: `${Math.round((completedCount / SETUP_STEPS.length) * 100)}%`,
              },
            ]}
          />
        </View>
      </View>

      <Pressable
        onPress={() => void handleRequestNotifications()}
        style={({ pressed }) => [
          styles.notifButton,
          pressed && styles.pressed,
        ]}
      >
        <Ionicons name="notifications-outline" size={18} color="#38BDF8" />
        <Text style={styles.notifButtonText}>
          {notificationGranted === true
            ? 'Notificações iOS autorizadas'
            : notificationGranted === false
              ? 'Permissão negada (ativar nos Ajustes do iOS)'
              : 'Ativar notificações de aviso (1 min e fim da janela)'}
        </Text>
      </Pressable>

      {SETUP_STEPS.map((step) => {
        const isDone = Boolean(completedSteps[step.id]);
        return (
          <View
            key={step.id}
            style={[styles.stepCard, isDone && styles.stepCardDone]}
          >
            <View style={styles.stepTop}>
              <View style={styles.stepBadge}>
                <Text style={styles.stepBadgeText}>{step.badge}</Text>
              </View>
              <Text style={styles.stepSummary}>{step.summary}</Text>
            </View>

            <Text style={styles.stepTitle}>{step.title}</Text>

            <View style={styles.instructionsList}>
              {step.instructions.map((line, index) => (
                <View key={index} style={styles.instructionRow}>
                  <Text style={styles.instructionIndex}>{index + 1}.</Text>
                  <Text style={styles.instructionText}>{line}</Text>
                </View>
              ))}
            </View>

            <Pressable
              onPress={() => void toggleStep(step.id)}
              style={({ pressed }) => [
                styles.checkButton,
                isDone && styles.checkButtonDone,
                pressed && styles.pressed,
              ]}
            >
              <Ionicons
                name={isDone ? 'checkbox' : 'square-outline'}
                size={20}
                color={isDone ? '#34D399' : '#94A3B8'}
              />
              <Text
                style={[
                  styles.checkButtonText,
                  isDone && styles.checkButtonTextDone,
                ]}
              >
                {isDone ? 'Configuração concluída' : 'Marcar como configurado'}
              </Text>
            </Pressable>
          </View>
        );
      })}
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
  progressCard: {
    backgroundColor: '#111827',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#1E293B',
    marginBottom: 12,
  },
  progressHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  progressTextGroup: {
    flex: 1,
  },
  progressTitle: {
    color: '#F8FAFC',
    fontSize: 16,
    fontWeight: '700',
  },
  progressSubtitle: {
    color: '#94A3B8',
    fontSize: 13,
    marginTop: 2,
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
  progressFillDone: {
    backgroundColor: '#34D399',
  },
  notifButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#0F172A',
    borderWidth: 1,
    borderColor: '#1E3A8A',
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    marginBottom: 16,
  },
  notifButtonText: {
    color: '#BAE6FD',
    fontSize: 13,
    fontWeight: '600',
  },
  stepCard: {
    backgroundColor: '#111827',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#1E293B',
    marginBottom: 14,
  },
  stepCardDone: {
    borderColor: '#065F46',
  },
  stepTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  stepBadge: {
    backgroundColor: '#0F172A',
    borderWidth: 1,
    borderColor: '#38BDF8',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  stepBadgeText: {
    color: '#38BDF8',
    fontSize: 11,
    fontWeight: '700',
  },
  stepSummary: {
    color: '#94A3B8',
    fontSize: 12,
    flex: 1,
  },
  stepTitle: {
    color: '#F8FAFC',
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 10,
  },
  instructionsList: {
    gap: 8,
    marginBottom: 14,
  },
  instructionRow: {
    flexDirection: 'row',
    gap: 8,
  },
  instructionIndex: {
    color: '#38BDF8',
    fontSize: 13,
    fontWeight: '700',
    width: 16,
  },
  instructionText: {
    color: '#CBD5E1',
    fontSize: 13,
    lineHeight: 19,
    flex: 1,
  },
  checkButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#0B0F19',
    borderWidth: 1,
    borderColor: '#334155',
    borderRadius: 10,
    paddingVertical: 11,
  },
  checkButtonDone: {
    backgroundColor: '#064E3B',
    borderColor: '#059669',
  },
  checkButtonText: {
    color: '#CBD5E1',
    fontSize: 13,
    fontWeight: '700',
  },
  checkButtonTextDone: {
    color: '#A7F3D0',
  },
  pressed: {
    opacity: 0.8,
  },
});
