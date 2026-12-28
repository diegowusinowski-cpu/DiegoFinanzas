import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { useStore } from '../data/store';
import { friendlyDate, monthKey, shiftMonth } from '../domain/dates';
import { formatMoney, parseAmount } from '../domain/money';
import { TYPE_LABEL, type Movement, type MovementType } from '../domain/types';
import { Button, Card, Chip, Field, Screen, SectionTitle, T } from '../ui/kit';
import { CategoryPicker, EditSheet, MovementCard, TYPES } from '../ui/movements';
import { colors, fonts, space, typeColor } from '../ui/theme';

type Period = 'current' | 'previous' | 'all';
const PERIODS: [Period, string][] = [['current', 'Este mes'], ['previous', 'Mes pasado'], ['all', 'Todo']];
const PAGE = 60;

export default function Registro() {
  const { movements, categories, today, addMovement, editMovement } = useStore();
  const [amount, setAmount] = useState('');
  const [lastId, setLastId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState<Movement | null>(null);
  const [period, setPeriod] = useState<Period>('current');
  const [type, setType] = useState<MovementType | null>(null);
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [limit, setLimit] = useState(PAGE);

  const cents = parseAmount(amount);
  const last = movements.find((m) => m.id === lastId);

  const add = async (t: MovementType) => {
    if (!cents || saving) return;
    setSaving(true);
    try {
      setLastId(await addMovement({ type: t, amount: cents, categoryId: null, date: today, note: '', tags: [] }));
      setAmount('');
    } finally {
      setSaving(false);
    }
  };

  const month = period === 'previous' ? shiftMonth(monthKey(today), -1) : monthKey(today);
  const filtered = movements.filter(
    (m) =>
      (period === 'all' || monthKey(m.date) === month) &&
      (!type || m.type === type) &&
      (!categoryId || m.categoryId === categoryId),
  );
  const visible = filtered.slice(0, limit);

  return (
    <Screen title="Registro" eyebrow="Monto + tipo. Listo.">
      <Card style={{ gap: space.md }}>
        <Field
          value={amount}
          onChangeText={setAmount}
          placeholder="$ 0"
          keyboardType="decimal-pad"
          accessibilityLabel="Monto"
          style={styles.amount}
        />
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          {TYPES.map((t) => (
            <Button key={t} label={TYPE_LABEL[t]} color={typeColor[t]} disabled={!cents || saving} onPress={() => add(t)} style={{ flex: 1 }} />
          ))}
        </View>
        {last ? (
          <View style={{ gap: space.sm }}>
            <T style={{ color: colors.muted, fontSize: 12 }}>
              Guardado: {TYPE_LABEL[last.type].toLowerCase()} de {formatMoney(last.amount)}. Si querés, elegí categoría:
            </T>
            <CategoryPicker
              type={last.type}
              value={last.categoryId}
              onChange={(id) => editMovement(last.id, { ...last, categoryId: id })}
            />
            <Button label="Fecha, nota y etiquetas" kind="ghost" onPress={() => setEditing(last)} />
          </View>
        ) : null}
      </Card>

      <SectionTitle>Historial</SectionTitle>
      <View style={styles.wrap}>
        {PERIODS.map(([id, label]) => (
          <Chip key={id} label={label} active={period === id} onPress={() => { setPeriod(id); setLimit(PAGE); }} />
        ))}
      </View>
      <View style={styles.wrap}>
        {TYPES.map((t) => (
          <Chip key={t} label={TYPE_LABEL[t]} color={typeColor[t]} active={type === t} onPress={() => { setType(type === t ? null : t); setCategoryId(null); }} />
        ))}
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm }}>
        {categories
          .filter((c) => (!type || c.kind === type) && movements.some((m) => m.categoryId === c.id))
          .map((c) => (
            <Chip key={c.id} label={c.name} icon={c.icon} color={c.color} active={categoryId === c.id} onPress={() => setCategoryId(categoryId === c.id ? null : c.id)} />
          ))}
      </ScrollView>

      {visible.length === 0 ? <T style={{ color: colors.muted }}>Nada con esos filtros.</T> : null}
      {visible.map((m, i) => (
        <View key={m.id} style={{ gap: space.sm }}>
          {m.date !== visible[i - 1]?.date ? <T style={styles.day}>{friendlyDate(m.date, today)}</T> : null}
          <MovementCard movement={m} onPress={() => setEditing(m)} />
        </View>
      ))}
      {filtered.length > limit ? <Button label="Ver más" kind="ghost" onPress={() => setLimit(limit + PAGE)} /> : null}
      <EditSheet movement={editing} onClose={() => setEditing(null)} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  amount: { fontFamily: fonts.displayBold, fontSize: 40, textAlign: 'center' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  day: { color: colors.faint, fontSize: 12, marginTop: space.sm },
});
