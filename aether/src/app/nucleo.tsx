import Constants from 'expo-constants';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { MODELS } from '../ai/aether';
import { useStore } from '../data/store';
import { parseBackup } from '../domain/backup';
import { formatMoney, parseAmount } from '../domain/money';
import { toCSV, toJSON } from '../domain/export';
import { TYPE_LABEL, type MovementType } from '../domain/types';
import { pickTextFile } from '../platform/pick';
import { shareTextFile } from '../platform/share';
import { Button, Card, Chip, Confirm, Field, Icon, Screen, SectionTitle, T } from '../ui/kit';
import { TYPES } from '../ui/movements';
import { colors, fonts, space, typeColor } from '../ui/theme';

const ICONS = ['pricetag-outline', 'paw-outline', 'game-controller-outline', 'school-outline', 'barbell-outline', 'car-outline', 'cafe-outline', 'musical-notes-outline', 'shirt-outline', 'heart-outline', 'construct-outline', 'phone-portrait-outline'];
const PALETTE = ['#F2A65A', '#F07FA8', '#B59AF0', '#6FB7E8', '#6FD3B5', '#C9D36B', '#E88F7A', '#A6A3B0'];

export default function Nucleo() {
  const store = useStore();
  const { movements, categories, messages, goal, model, hasKey, today } = store;
  const [goalText, setGoalText] = useState(goal ? formatMoney(goal).slice(1) : '');
  const [keyText, setKeyText] = useState('');
  const [name, setName] = useState('');
  const [kind, setKind] = useState<MovementType>('expense');
  const [icon, setIcon] = useState(ICONS[0]!);
  const [color, setColor] = useState(PALETTE[0]!);
  const [confirm, setConfirm] = useState<null | 'wipe' | 'wipe2' | { id: string; name: string }>(null);
  const [status, setStatus] = useState('');

  const goalCents = goalText.trim() === '' || goalText.trim() === '0' ? 0 : parseAmount(goalText);

  const exportData = async (format: 'json' | 'csv') => {
    try {
      const content = format === 'json' ? toJSON({ movements, categories, goal, messages }) : toCSV(movements, categories);
      await shareTextFile(`aether-${today}.${format}`, content, format === 'json' ? 'application/json' : 'text/csv');
      setStatus('');
    } catch (e) {
      setStatus(e instanceof Error ? e.message : 'No se pudo exportar.');
    }
  };

  const importData = async () => {
    try {
      const content = await pickTextFile();
      if (content === null) return;
      const backup = parseBackup(content);
      await store.restore(backup);
      if (backup.goal > 0) setGoalText(formatMoney(backup.goal).slice(1));
      setStatus(`Respaldo importado: ${backup.movements.length} movimientos.`);
    } catch (e) {
      setStatus(e instanceof Error ? e.message : 'No se pudo importar.');
    }
  };

  const addCategory = async () => {
    const clean = name.trim();
    if (!clean) return;
    if (categories.some((c) => !c.archived && c.kind === kind && c.name.toLowerCase() === clean.toLowerCase())) {
      setStatus('Ya existe una categoría con ese nombre.');
      return;
    }
    await store.addCategory({ name: clean, icon, color, kind });
    setName('');
    setStatus('');
  };

  return (
    <Screen title="Núcleo" eyebrow="Ajustes y datos">
      <SectionTitle>Meta de ahorro mensual</SectionTitle>
      <Card style={{ gap: space.sm }}>
        <Field value={goalText} onChangeText={setGoalText} keyboardType="decimal-pad" placeholder="Ej: 200.000" accessibilityLabel="Meta de ahorro mensual" />
        <Button label={goalCents === goal && goal > 0 ? 'Meta guardada' : 'Guardar meta'} disabled={goalCents === null || goalCents === goal} onPress={() => store.setGoal(goalCents ?? 0)} />
      </Card>

      <SectionTitle>Cerebro de Aether</SectionTitle>
      <Card style={{ gap: space.sm }}>
        <T style={{ color: colors.muted, fontSize: 13, lineHeight: 19 }}>
          {hasKey
            ? 'API key guardada en este dispositivo.'
            : 'Pegá tu API key de Anthropic (platform.claude.com). Se guarda cifrada en este teléfono.'}
          {' '}Al chatear, tus movimientos y la conversación se envían a la API de Anthropic.
        </T>
        <Field value={keyText} onChangeText={setKeyText} placeholder="sk-ant-…" secureTextEntry autoCapitalize="none" autoCorrect={false} accessibilityLabel="API key" />
        <Button label={hasKey ? 'Reemplazar key' : 'Guardar key'} disabled={!keyText.trim()} onPress={async () => { await store.setKey(keyText.trim()); setKeyText(''); }} />
        {hasKey ? <Button label="Quitar key" kind="ghost" color={colors.expense} onPress={() => store.setKey(null)} /> : null}
        {MODELS.map((m) => (
          <Pressable key={m.id} onPress={() => store.setModel(m.id)} accessibilityRole="radio" accessibilityState={{ checked: model === m.id }} style={{ flexDirection: 'row', gap: space.md, alignItems: 'center', paddingVertical: 6 }}>
            <Icon name={model === m.id ? 'radio-button-on' : 'radio-button-off'} color={model === m.id ? colors.accent : colors.faint} />
            <View style={{ flex: 1 }}>
              <T style={{ fontFamily: fonts.medium }}>{m.label}</T>
              <T style={{ color: colors.muted, fontSize: 12 }}>{m.hint}</T>
            </View>
          </Pressable>
        ))}
      </Card>

      <SectionTitle>Categorías</SectionTitle>
      <Card style={{ gap: space.md }}>
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          {TYPES.map((t) => <Chip key={t} label={TYPE_LABEL[t]} color={typeColor[t]} active={kind === t} onPress={() => setKind(t)} />)}
        </View>
        {categories.filter((c) => c.kind === kind && !c.archived).map((c) => (
          <View key={c.id} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
            <Icon name={c.icon} color={c.color} />
            <T style={{ flex: 1 }}>{c.name}</T>
            <Pressable onPress={() => setConfirm({ id: c.id, name: c.name })} hitSlop={10} accessibilityRole="button" accessibilityLabel={`Quitar ${c.name}`}>
              <Icon name="close" color={colors.faint} />
            </Pressable>
          </View>
        ))}
        <Field value={name} onChangeText={setName} placeholder="Nueva categoría" accessibilityLabel="Nombre de la nueva categoría" maxLength={24} />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
          {ICONS.map((i) => (
            <Pressable key={i} onPress={() => setIcon(i)} accessibilityRole="button" accessibilityLabel={`Icono ${i}`} style={{ padding: 9, borderRadius: 12, borderWidth: 1, borderColor: icon === i ? color : colors.border }}>
              <Icon name={i} color={icon === i ? color : colors.muted} />
            </Pressable>
          ))}
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
          {PALETTE.map((p) => (
            <Pressable key={p} onPress={() => setColor(p)} accessibilityRole="button" accessibilityLabel={`Color ${p}`} style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: p, borderWidth: 3, borderColor: color === p ? colors.text : colors.surface }} />
          ))}
        </View>
        <Button label="Agregar categoría" disabled={!name.trim()} onPress={addCategory} />
      </Card>

      <SectionTitle>Tus datos</SectionTitle>
      <Card style={{ gap: space.sm }}>
        <T style={{ color: colors.muted, fontSize: 13 }}>{movements.length} movimientos guardados en este dispositivo.</T>
        <Button label="Exportar JSON (todo)" kind="ghost" onPress={() => exportData('json')} />
        <Button label="Exportar CSV (movimientos)" kind="ghost" onPress={() => exportData('csv')} />
        <Button label="Importar respaldo (JSON)" kind="ghost" onPress={importData} />
        <Button label="Borrar todo y reiniciar" kind="ghost" color={colors.expense} onPress={() => setConfirm('wipe')} />
      </Card>
      {status ? <T style={{ color: colors.warn }} accessibilityRole="alert">{status}</T> : null}

      <SectionTitle>Acerca de</SectionTitle>
      <Card style={{ gap: 4 }}>
        <T style={{ fontFamily: fonts.displayBold }}>Aether {Constants.expoConfig?.version}</T>
        <T style={{ color: colors.muted, fontSize: 13, lineHeight: 19 }}>
          Compañero privado. Sin cuentas ni servidores propios: todo vive acá; solo el chat necesita internet.
        </T>
      </Card>

      <Confirm
        visible={confirm !== null}
        title={confirm === 'wipe' ? '¿Borrar todo?' : confirm === 'wipe2' ? '¿Seguro seguro?' : `¿Quitar ${typeof confirm === 'object' ? confirm?.name : ''}?`}
        message={
          confirm === 'wipe'
            ? 'Movimientos, chat, meta, categorías propias y API key. Exportá antes si querés conservar algo.'
            : confirm === 'wipe2'
              ? 'Esto es definitivo. No hay copia en ningún lado.'
              : 'Deja de ofrecerse en movimientos nuevos. El historial conserva su nombre.'
        }
        action={confirm === 'wipe' ? 'Continuar' : confirm === 'wipe2' ? 'Borrar todo' : 'Quitar'}
        onCancel={() => setConfirm(null)}
        onConfirm={async () => {
          if (confirm === 'wipe') return setConfirm('wipe2');
          if (confirm === 'wipe2') {
            await store.reset();
            setGoalText('');
          } else if (confirm) await store.removeCategory(confirm.id);
          setConfirm(null);
        }}
      />
    </Screen>
  );
}
