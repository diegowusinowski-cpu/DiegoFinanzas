import * as Network from 'expo-network';
import { fetch as expoFetch } from 'expo/fetch';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { FlatList, KeyboardAvoidingView, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AetherError, OFFLINE_MESSAGE, askAether, friendlyError } from '../ai/aether';
import { useStore } from '../data/store';
import type { ChatMessage } from '../domain/types';
import { getApiKey } from '../platform/secrets';
import { Button, Chip, Confirm, Icon, T } from '../ui/kit';
import { colors, fonts, space } from '../ui/theme';

const SUGGESTIONS = [
  '¿En qué se me fue la plata esta semana?',
  '¿Estoy gastando como idiota otra vez?',
  'Armame un plan para ahorrar 200 lucas este mes',
  'Contame una verdad incómoda sobre mis gastos',
];

export default function AetherChat() {
  const { messages, movements, categories, goal, today, model, hasKey, addMessage, clearChat } = useStore();
  const insets = useSafeAreaInsets();
  const { ask } = useLocalSearchParams<{ ask?: string }>();
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [partial, setPartial] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const running = useRef(false);

  /** Responde al historial dado; sirve para un mensaje nuevo y para reintentar. */
  const reply = useCallback(
    async (history: ChatMessage[]) => {
      setError(null);
      try {
        const apiKey = await getApiKey();
        if (!apiKey) throw new AetherError('Todavía no tengo cerebro: cargá tu API key en Núcleo.');
        const network = await Network.getNetworkStateAsync();
        if (network.isConnected === false) throw new AetherError(OFFLINE_MESSAGE);
        const answer = await askAether({
          apiKey,
          model,
          history,
          data: { movements, categories, goal, today },
          onText: setPartial,
          fetch: expoFetch as unknown as typeof fetch,
        });
        await addMessage('assistant', answer);
      } catch (e) {
        setError(friendlyError(e));
      } finally {
        setPartial('');
      }
    },
    [model, movements, categories, goal, today, addMessage],
  );

  const run = useCallback(async (task: () => Promise<void>) => {
    if (running.current) return;
    running.current = true;
    setBusy(true);
    try {
      await task();
    } finally {
      running.current = false;
      setBusy(false);
    }
  }, []);

  const send = useCallback(
    (text: string) => {
      const content = text.trim();
      if (!content || running.current) return;
      setDraft('');
      void run(async () => {
        const message = await addMessage('user', content);
        await reply([...messages, message]);
      });
    },
    [run, addMessage, reply, messages],
  );

  // Preguntas que llegan desde otra pestaña (Espejo).
  useEffect(() => {
    if (ask && !running.current) {
      router.setParams({ ask: '' });
      send(ask);
    }
  }, [ask, send]);

  const pending = !busy && messages.at(-1)?.role === 'user';
  const items: ChatMessage[] = busy
    ? [...messages, { id: 'partial', role: 'assistant', content: partial || '…', createdAt: '' }]
    : messages;

  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={[styles.header, { paddingTop: insets.top + space.md }]}>
        <View style={styles.orb}><Icon name="sparkles" color={colors.accent} /></View>
        <View style={{ flex: 1 }}>
          <T style={{ fontFamily: fonts.displayBold, fontSize: 20 }}>Aether</T>
          <T style={{ color: colors.muted, fontSize: 12 }}>{busy ? 'pensando…' : 've tus números, no te miente'}</T>
        </View>
        {messages.length > 0 && !busy ? (
          <Pressable onPress={() => setConfirming(true)} hitSlop={12} accessibilityRole="button" accessibilityLabel="Borrar conversación">
            <Icon name="trash-outline" color={colors.faint} />
          </Pressable>
        ) : null}
      </View>

      <FlatList
        // Invertida: lo último queda siempre a la vista sin calcular scroll.
        inverted={items.length > 0}
        data={[...items].reverse()}
        keyExtractor={(m) => m.id}
        contentContainerStyle={{ padding: space.md, gap: space.md }}
        keyboardShouldPersistTaps="handled"
        renderItem={({ item }) => (
          <View style={[styles.bubble, item.role === 'user' ? styles.mine : styles.theirs]}>
            <T selectable style={{ lineHeight: 23 }}>{item.content}</T>
          </View>
        )}
        ListEmptyComponent={
          <View style={{ gap: space.md, paddingTop: space.xl }}>
            <T style={{ fontFamily: fonts.display, fontSize: 22, lineHeight: 30 }}>
              Preguntame lo que quieras. De plata, de la vida o de esa idea dudosa.
            </T>
            <View style={{ gap: space.sm, alignItems: 'flex-start' }}>
              {SUGGESTIONS.map((s) => <Chip key={s} label={s} onPress={() => send(s)} />)}
            </View>
          </View>
        }
      />

      {!hasKey ? (
        <View style={styles.notice}>
          <T style={{ flex: 1, fontSize: 13 }}>Para pensar necesito una API key de Anthropic.</T>
          <Button label="Ir a Núcleo" kind="ghost" onPress={() => router.navigate('/nucleo')} />
        </View>
      ) : null}
      {pending || error ? (
        <View style={styles.notice}>
          <T style={{ flex: 1, fontSize: 13, color: colors.warn }}>{error ?? 'Tu último mensaje quedó sin respuesta.'}</T>
          {pending ? <Button label="Reintentar" kind="ghost" onPress={() => void run(() => reply(messages))} /> : null}
        </View>
      ) : null}

      <View style={styles.composer}>
        <TextInput
          value={draft}
          onChangeText={setDraft}
          placeholder="Escribile a Aether…"
          placeholderTextColor={colors.faint}
          selectionColor={colors.accent}
          keyboardAppearance="dark"
          multiline
          accessibilityLabel="Mensaje"
          style={styles.input}
        />
        <Pressable
          onPress={() => send(draft)}
          disabled={busy || !draft.trim()}
          accessibilityRole="button"
          accessibilityLabel="Enviar"
          style={[styles.send, (busy || !draft.trim()) && { opacity: 0.3 }]}
        >
          <Icon name="arrow-up" color={colors.bg} size={22} />
        </Pressable>
      </View>

      <Confirm
        visible={confirming}
        title="¿Borrar la conversación?"
        message="Me olvido de lo que charlamos. Tus movimientos quedan intactos."
        action="Borrar"
        onCancel={() => setConfirming(false)}
        onConfirm={() => {
          setConfirming(false);
          setError(null);
          void clearChat();
        }}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.lg, paddingBottom: space.md, borderBottomWidth: 1, borderBottomColor: colors.border },
  orb: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.accentDim, alignItems: 'center', justifyContent: 'center' },
  bubble: { maxWidth: '88%', paddingHorizontal: 15, paddingVertical: 11, borderRadius: 20 },
  mine: { alignSelf: 'flex-end', backgroundColor: colors.accentDim, borderBottomRightRadius: 6 },
  theirs: { alignSelf: 'flex-start', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderBottomLeftRadius: 6 },
  notice: { flexDirection: 'row', alignItems: 'center', gap: space.sm, marginHorizontal: space.md, marginBottom: space.sm, padding: 12, borderRadius: 14, backgroundColor: colors.raised },
  composer: { flexDirection: 'row', alignItems: 'flex-end', gap: space.sm, padding: space.md, paddingTop: space.sm },
  input: { flex: 1, maxHeight: 120, minHeight: 46, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 23, paddingHorizontal: 18, paddingVertical: 12, color: colors.text, fontFamily: fonts.regular, fontSize: 15 },
  send: { width: 46, height: 46, borderRadius: 23, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' },
});
