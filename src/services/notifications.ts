import * as Notifications from 'expo-notifications';

export interface ScheduledWindowNotifications {
  warningId: string | null;
  expirationId: string | null;
}

let activeNotificationIds: ScheduledWindowNotifications = {
  warningId: null,
  expirationId: null,
};

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function requestNotificationPermissions(): Promise<boolean> {
  try {
    const current = await Notifications.getPermissionsAsync();
    if (current.granted) {
      return true;
    }

    const requested = await Notifications.requestPermissionsAsync({
      ios: {
        allowAlert: true,
        allowBadge: false,
        allowSound: true,
        // Conta Apple gratuita não possui entitlement de Critical Alerts;
        // utilizamos som padrão + interruptionLevel 'timeSensitive' no agendamento.
        allowCriticalAlerts: false,
      },
    });

    return requested.granted;
  } catch {
    return false;
  }
}

async function cancelNotificationById(id: string | null): Promise<void> {
  if (!id) {
    return;
  }
  try {
    await Notifications.cancelScheduledNotificationAsync(id);
  } catch {
    // A notificação pode já ter sido disparada ou removida pelo sistema.
  }
}

export async function cancelWindowNotifications(
  ids?: ScheduledWindowNotifications
): Promise<void> {
  const target = ids ?? activeNotificationIds;

  await Promise.all([
    cancelNotificationById(target.warningId),
    cancelNotificationById(target.expirationId),
  ]);

  if (
    !ids ||
    (ids.warningId === activeNotificationIds.warningId &&
      ids.expirationId === activeNotificationIds.expirationId)
  ) {
    activeNotificationIds = { warningId: null, expirationId: null };
  }
}

export async function scheduleWindowNotifications(
  durationMinutes: number
): Promise<ScheduledWindowNotifications> {
  const hasPermission = await requestNotificationPermissions();
  if (!hasPermission) {
    return { warningId: null, expirationId: null };
  }

  await cancelWindowNotifications();

  const totalSeconds = Math.max(1, Math.round(durationMinutes * 60));
  let warningId: string | null = null;

  if (totalSeconds > 60) {
    warningId = await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Focus Shield — Falta 1 minuto',
        body: 'Sua janela no Instagram está quase no fim. Conclua o que veio fazer.',
        sound: true,
        interruptionLevel: 'timeSensitive',
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: totalSeconds - 60,
        repeats: false,
      },
    });
  }

  const expirationId = await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Tempo esgotado — Focus Shield',
      body: 'Sua janela de uso do Instagram terminou. Volte para suas tarefas.',
      sound: true,
      interruptionLevel: 'timeSensitive',
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: totalSeconds,
      repeats: false,
    },
  });

  activeNotificationIds = { warningId, expirationId };
  return activeNotificationIds;
}
