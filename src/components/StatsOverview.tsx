import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { DailyMetrics } from '../types';

export interface StatsOverviewProps {
  metrics: DailyMetrics;
  title?: string;
}

export function StatsOverview({
  metrics,
  title = 'Resumo de Hoje',
}: StatsOverviewProps) {
  return (
    <View style={styles.container}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <View style={styles.grid}>
        <View style={styles.statCard}>
          <Ionicons name="time-outline" size={20} color="#38BDF8" />
          <Text style={styles.statValue}>{metrics.totalMinutesUsed} min</Text>
          <Text style={styles.statLabel}>Uso no Instagram</Text>
        </View>

        <View style={[styles.statCard, styles.statCardHighlight]}>
          <Ionicons name="shield-checkmark-outline" size={20} color="#34D399" />
          <Text style={[styles.statValue, styles.statValueGreen]}>
            {metrics.blockedImpulsesCount}
          </Text>
          <Text style={styles.statLabel}>Impulsos evitados</Text>
        </View>

        <View style={styles.statCard}>
          <Ionicons name="layers-outline" size={20} color="#F59E0B" />
          <Text style={styles.statValue}>{metrics.sessionsCount}</Text>
          <Text style={styles.statLabel}>Janelas abertas</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 16,
  },
  sectionTitle: {
    color: '#CBD5E1',
    fontSize: 13,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: 8,
  },
  grid: {
    flexDirection: 'row',
    gap: 8,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#111827',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: '#1E293B',
    alignItems: 'center',
    gap: 4,
  },
  statCardHighlight: {
    borderColor: '#065F46',
    backgroundColor: '#0B1A16',
  },
  statValue: {
    color: '#F8FAFC',
    fontSize: 18,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  statValueGreen: {
    color: '#34D399',
  },
  statLabel: {
    color: '#94A3B8',
    fontSize: 11,
    textAlign: 'center',
  },
});
