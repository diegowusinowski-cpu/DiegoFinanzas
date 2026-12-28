import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useStore } from '../data/store';
import { monthKey, monthName, shiftMonth } from '../domain/dates';
import { formatMoney } from '../domain/money';
import { detectPatterns, type Pattern } from '../domain/patterns';
import { byCategory, inMonth, previousMonthComparable, totals } from '../domain/stats';
import { Button, Card, Icon, Screen, SectionTitle, T } from '../ui/kit';
import { colors, fonts, space } from '../ui/theme';

const TONE: Record<Pattern['tone'], { color: string; icon: string }> = {
  alert: { color: colors.expense, icon: 'alert-circle-outline' },
  warn: { color: colors.warn, icon: 'eye-outline' },
  good: { color: colors.income, icon: 'checkmark-circle-outline' },
};

function delta(now: number, before: number): { text: string; up: boolean } | null {
  if (before <= 0) return null;
  const change = Math.round((now / before - 1) * 100);
  return { text: `${change > 0 ? '+' : ''}${change}%`, up: change > 0 };
}

export default function Espejo() {
  const { movements, categories, today } = useStore();
  const current = monthKey(today);
  const [key, setKey] = useState(current);
  const month = inMonth(movements, key);
  const previous = previousMonthComparable(movements, key, today);
  const now = totals(month);
  const before = totals(previous);
  const cats = byCategory(month, categories);
  const prevCats = byCategory(previous, categories);
  const patterns = key === current ? detectPatterns(movements, categories, today) : [];
  const max = cats[0]?.total ?? 0;
  const total = delta(now.expense, before.expense);
  const prevName = monthName(shiftMonth(key, -1));

  const critique = () =>
    router.navigate({
      pathname: '/aether',
      params: {
        ask: `Mirá mis gastos de ${monthName(key)} ${key.slice(0, 4)}, comparalos con ${prevName} y decime sin vueltas qué ves y qué criticarías.`,
      },
    });

  const arrow = (to: number, icon: string, label: string, disabled: boolean) => (
    <Pressable onPress={() => setKey(shiftMonth(key, to))} disabled={disabled} hitSlop={10} accessibilityRole="button" accessibilityLabel={label} style={{ opacity: disabled ? 0.25 : 1, padding: 4 }}>
      <Icon name={icon} />
    </Pressable>
  );

  return (
    <Screen
      title="Espejo"
      eyebrow={`${monthName(key)} ${key.slice(0, 4)}`}
      right={<View style={{ flexDirection: 'row', gap: space.md }}>{arrow(-1, 'chevron-back', 'Mes anterior', false)}{arrow(1, 'chevron-forward', 'Mes siguiente', key >= current)}</View>}
    >
      <Card style={{ gap: 6 }}>
        <T style={styles.muted}>Gastaste</T>
        <T style={{ fontFamily: fonts.displayBold, fontSize: 36 }}>{formatMoney(now.expense)}</T>
        <T style={styles.muted}>
          {total ? (
            <T style={{ color: total.up ? colors.expense : colors.income, fontSize: 13 }}>{total.text} </T>
          ) : null}
          {before.expense > 0
            ? `vs. ${formatMoney(before.expense)} ${key === current ? `a esta altura de ${prevName}` : `en ${prevName}`}`
            : `Sin datos de ${prevName} para comparar.`}
        </T>
      </Card>

      <SectionTitle>Por categoría</SectionTitle>
      {cats.length === 0 ? (
        <Card><T style={styles.muted}>Sin gastos en este mes. El espejo no refleja nada.</T></Card>
      ) : (
        <Card style={{ gap: space.md }}>
          {cats.map((c) => {
            const d = delta(c.total, prevCats.find((p) => p.categoryId === c.categoryId)?.total ?? 0);
            return (
              <View key={c.categoryId ?? 'none'} style={{ gap: 6 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
                  <Icon name={c.icon} size={16} color={c.color} />
                  <T style={{ flex: 1 }} numberOfLines={1}>{c.name}</T>
                  {d ? <T style={{ fontSize: 12, color: d.up ? colors.expense : colors.income }}>{d.text}</T> : null}
                  <T style={{ fontFamily: fonts.display }}>{formatMoney(c.total)}</T>
                </View>
                <View style={styles.track}>
                  <View style={[styles.bar, { width: `${max ? (c.total / max) * 100 : 0}%`, backgroundColor: c.color }]} />
                </View>
                <T style={{ color: colors.faint, fontSize: 11 }}>{Math.round(c.share * 100)}% del gasto</T>
              </View>
            );
          })}
        </Card>
      )}

      {key === current ? (
        <>
          <SectionTitle>Patrones detectados</SectionTitle>
          {patterns.length === 0 ? (
            <Card><T style={styles.muted}>Todavía no hay suficiente material para sacarte la ficha.</T></Card>
          ) : (
            patterns.map((p) => (
              <Card key={p.id} style={{ flexDirection: 'row', gap: space.md }}>
                <Icon name={TONE[p.tone].icon} color={TONE[p.tone].color} />
                <View style={{ flex: 1, gap: 2 }}>
                  <T style={{ fontFamily: fonts.medium }}>{p.title}</T>
                  <T style={styles.muted}>{p.detail}</T>
                </View>
              </Card>
            ))
          )}
        </>
      ) : null}

      <Button label="Que Aether me lo critique" onPress={critique} disabled={month.length === 0} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  muted: { color: colors.muted, fontSize: 13 },
  track: { height: 8, borderRadius: 4, backgroundColor: colors.raised },
  bar: { height: 8, borderRadius: 4 },
});
