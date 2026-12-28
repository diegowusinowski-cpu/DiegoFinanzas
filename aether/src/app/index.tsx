import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useStore } from '../data/store';
import { monthKey, monthName } from '../domain/dates';
import { formatMoney } from '../domain/money';
import { balance, inMonth, totals } from '../domain/stats';
import type { Movement } from '../domain/types';
import { flowLine } from '../domain/voice';
import { Card, Icon, Screen, SectionTitle, T } from '../ui/kit';
import { EditSheet, MovementCard } from '../ui/movements';
import { colors, fonts, space } from '../ui/theme';

const SEGMENTS = 24;

export default function Flujo() {
  const { movements, goal, today } = useStore();
  const [editing, setEditing] = useState<Movement | null>(null);
  const month = totals(inMonth(movements, monthKey(today)));
  const available = balance(movements);
  const saved = totals(movements).saving;
  const progress = goal > 0 ? Math.min(month.saving / goal, 1) : 0;

  const summary = [
    { label: 'Ingresos', value: month.income, color: colors.income },
    { label: 'Gastos', value: month.expense, color: colors.expense },
    { label: 'Quedó', value: month.income - month.expense, color: colors.text },
  ];

  return (
    <Screen title="Flujo" eyebrow={`${monthName(monthKey(today))} ${today.slice(0, 4)}`}>
      <View style={{ paddingVertical: space.md }}>
        <T style={styles.label}>Disponible</T>
        <T style={[styles.balance, available < 0 && { color: colors.expense }]} numberOfLines={1} adjustsFontSizeToFit>
          {formatMoney(available)}
        </T>
        {saved > 0 ? <T style={{ color: colors.saving, fontSize: 13 }}>+ {formatMoney(saved)} apartados como ahorro</T> : null}
      </View>

      <Pressable onPress={() => router.navigate('/aether')} accessibilityRole="button" style={styles.voice}>
        <Icon name="sparkles" size={16} color={colors.accent} />
        <T style={{ flex: 1, lineHeight: 21 }}>{flowLine(movements, goal, today)}</T>
      </Pressable>

      <Card style={{ flexDirection: 'row' }}>
        {summary.map((s) => (
          <View key={s.label} style={{ flex: 1, gap: 4 }}>
            <T style={styles.label}>{s.label}</T>
            <T style={{ fontFamily: fonts.display, fontSize: 17, color: s.color }} numberOfLines={1} adjustsFontSizeToFit>
              {formatMoney(s.value)}
            </T>
          </View>
        ))}
      </Card>

      <Pressable onPress={() => router.navigate('/nucleo')} accessibilityRole="button">
        <Card style={{ gap: space.sm }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <T style={styles.label}>Energía de ahorro</T>
            <T style={{ color: colors.saving, fontFamily: fonts.display }}>{goal > 0 ? `${Math.floor((month.saving / goal) * 100)}%` : '—'}</T>
          </View>
          <View style={{ flexDirection: 'row', gap: 3 }} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: Math.round(progress * 100) }}>
            {Array.from({ length: SEGMENTS }, (_, i) => (
              <View key={i} style={[styles.segment, i < Math.round(progress * SEGMENTS) && { backgroundColor: colors.saving }]} />
            ))}
          </View>
          <T style={{ color: colors.muted, fontSize: 12 }}>
            {goal > 0 ? `${formatMoney(month.saving)} de ${formatMoney(goal)} este mes` : 'Definí tu meta mensual en Núcleo.'}
          </T>
        </Card>
      </Pressable>

      <SectionTitle>Últimos movimientos</SectionTitle>
      {movements.length === 0 ? (
        <Pressable onPress={() => router.navigate('/registro')} accessibilityRole="button">
          <Card><T style={{ color: colors.muted }}>Nada todavía. Tocá acá para cargar el primero.</T></Card>
        </Pressable>
      ) : (
        movements.slice(0, 5).map((m) => <MovementCard key={m.id} movement={m} onPress={() => setEditing(m)} />)
      )}
      <EditSheet movement={editing} onClose={() => setEditing(null)} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  label: { color: colors.muted, fontSize: 12 },
  balance: { fontFamily: fonts.displayBold, fontSize: 52, letterSpacing: -2 },
  voice: { flexDirection: 'row', gap: space.md, alignItems: 'flex-start', padding: space.md, borderRadius: 20, backgroundColor: colors.accentDim },
  segment: { flex: 1, height: 10, borderRadius: 3, backgroundColor: colors.raised },
});
