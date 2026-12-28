import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useStore } from '../data/store';
import { addDays, formatUserDate, friendlyDate, parseUserDate } from '../domain/dates';
import { formatMoney, parseAmount } from '../domain/money';
import { UNCATEGORIZED } from '../domain/stats';
import { TYPE_LABEL, type Movement, type MovementType } from '../domain/types';
import { Button, Chip, Confirm, Field, Icon, SectionTitle, Sheet, T } from './kit';
import { colors, fonts, space, typeColor } from './theme';

export const TYPES: MovementType[] = ['expense', 'income', 'saving'];
const SIGN: Record<MovementType, string> = { expense: '−', income: '+', saving: '' };

export function MovementCard({ movement, onPress }: { movement: Movement; onPress: () => void }) {
  const { categories, today } = useStore();
  const category = categories.find((c) => c.id === movement.categoryId) ?? UNCATEGORIZED;
  const meta = [friendlyDate(movement.date, today), movement.note, movement.tags.map((t) => `#${t}`).join(' ')]
    .filter(Boolean)
    .join(' · ');
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [styles.row, pressed && { opacity: 0.6 }]}>
      <View style={[styles.badge, { backgroundColor: category.color + '1F' }]}>
        <Icon name={category.icon} color={category.color} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <T style={{ fontFamily: fonts.medium }} numberOfLines={1}>{category.name}</T>
        <T style={{ color: colors.muted, fontSize: 12 }} numberOfLines={1}>{meta}</T>
      </View>
      <T style={{ fontFamily: fonts.display, fontSize: 16, color: movement.type === 'expense' ? colors.text : typeColor[movement.type] }}>
        {SIGN[movement.type]}{formatMoney(movement.amount)}
      </T>
    </Pressable>
  );
}

export function CategoryPicker({ type, value, onChange }: { type: MovementType; value: string | null; onChange: (id: string | null) => void }) {
  const { categories } = useStore();
  return (
    <View style={styles.wrap}>
      {categories
        .filter((c) => c.kind === type && (!c.archived || c.id === value))
        .map((c) => (
          <Chip key={c.id} label={c.name} icon={c.icon} color={c.color} active={value === c.id} onPress={() => onChange(value === c.id ? null : c.id)} />
        ))}
    </View>
  );
}

export function EditSheet({ movement, onClose }: { movement: Movement | null; onClose: () => void }) {
  // La key reinicia el formulario con cada movimiento distinto.
  return movement ? <EditForm key={movement.id} movement={movement} onClose={onClose} /> : null;
}

function EditForm({ movement, onClose }: { movement: Movement; onClose: () => void }) {
  const { today, editMovement, removeMovement } = useStore();
  const [type, setType] = useState(movement.type);
  const [amount, setAmount] = useState(formatMoney(movement.amount).slice(1));
  const [categoryId, setCategoryId] = useState(movement.categoryId);
  const [date, setDate] = useState(formatUserDate(movement.date));
  const [note, setNote] = useState(movement.note);
  const [tags, setTags] = useState(movement.tags.join(', '));
  const [confirming, setConfirming] = useState(false);

  const cents = parseAmount(amount);
  const iso = parseUserDate(date, today);

  const save = async () => {
    if (!cents || !iso) return;
    await editMovement(movement.id, {
      type,
      amount: cents,
      categoryId,
      date: iso,
      note: note.trim(),
      tags: [...new Set(tags.split(',').map((t) => t.trim().replace(/^#/, '')).filter(Boolean))],
    });
    onClose();
  };

  return (
    <Sheet visible onClose={onClose} title="Editar movimiento">
      <View style={styles.wrap}>
        {TYPES.map((t) => (
          <Chip
            key={t}
            label={TYPE_LABEL[t]}
            color={typeColor[t]}
            active={type === t}
            onPress={() => {
              if (t !== type) setCategoryId(null);
              setType(t);
            }}
          />
        ))}
      </View>
      <Field value={amount} onChangeText={setAmount} keyboardType="decimal-pad" accessibilityLabel="Monto" style={styles.amount} />
      <CategoryPicker type={type} value={categoryId} onChange={setCategoryId} />
      <SectionTitle>Fecha</SectionTitle>
      <View style={[styles.wrap, { alignItems: 'center' }]}>
        <Chip label="Hoy" active={iso === today} onPress={() => setDate(formatUserDate(today))} />
        <Chip label="Ayer" active={iso === addDays(today, -1)} onPress={() => setDate(formatUserDate(addDays(today, -1)))} />
        <Field value={date} onChangeText={setDate} placeholder="DD/MM/AAAA" accessibilityLabel="Fecha" style={{ flex: 1, minWidth: 130 }} />
      </View>
      {!iso ? <T style={{ color: colors.expense, fontSize: 12 }}>Esa fecha no existe. Formato DD/MM/AAAA.</T> : null}
      <Field value={note} onChangeText={setNote} placeholder="Nota (opcional)" accessibilityLabel="Nota" />
      <Field value={tags} onChangeText={setTags} placeholder="Etiquetas separadas por coma" accessibilityLabel="Etiquetas" autoCapitalize="none" />
      <Button label="Guardar cambios" onPress={save} disabled={!cents || !iso} />
      <Button label="Eliminar" kind="ghost" color={colors.expense} onPress={() => setConfirming(true)} />
      <Confirm
        visible={confirming}
        title="¿Eliminar este movimiento?"
        message={`${TYPE_LABEL[movement.type]} de ${formatMoney(movement.amount)}. No hay vuelta atrás.`}
        action="Eliminar"
        onCancel={() => setConfirming(false)}
        onConfirm={async () => {
          await removeMovement(movement.id);
          onClose();
        }}
      />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: 14, backgroundColor: colors.surface, borderRadius: 18, borderWidth: 1, borderColor: colors.border },
  badge: { width: 40, height: 40, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  amount: { fontFamily: fonts.display, fontSize: 30, textAlign: 'center' },
});
