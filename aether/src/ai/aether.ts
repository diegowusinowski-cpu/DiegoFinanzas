import Anthropic from '@anthropic-ai/sdk';

import type { ChatMessage } from '../domain/types';
import { QUERY_TOOL, buildSnapshot, runQuery, type DataSet } from './context';
import { PERSONA } from './persona';

export const MODELS = [
  { id: 'claude-opus-5-6', label: 'Opus 5.6', hint: 'El más agudo. USD 4 / 20 por millón de tokens.' },
  { id: 'claude-sonnet-5-6', label: 'Sonnet 5.6', hint: 'Muy bueno, a mitad de precio. USD 2 / 10.' },
  { id: 'claude-haiku-5-5', label: 'Haiku 5.5', hint: 'Rápido y casi gratis. USD 0,10 / 0,50.' },
] as const;

export const DEFAULT_MODEL: string = MODELS[0].id;

const HISTORY_LIMIT = 40;
const MAX_TOOL_ROUNDS = 5;

export class AetherError extends Error {}

export const OFFLINE_MESSAGE = 'Necesito conexión para pensar. Sin internet soy apenas una base de datos con actitud.';

export interface AskOptions {
  apiKey: string;
  model: string;
  history: ChatMessage[];
  data: DataSet;
  /** Recibe el texto acumulado a medida que llega. */
  onText?: (text: string) => void;
  fetch?: typeof fetch;
}

/** La API exige que la conversación empiece con un mensaje del usuario. */
export function toApiMessages(history: ChatMessage[]): Anthropic.Beta.BetaMessageParam[] {
  const recent = history.slice(-HISTORY_LIMIT);
  const start = recent.findIndex((m) => m.role === 'user');
  return start < 0 ? [] : recent.slice(start).map((m) => ({ role: m.role, content: m.content }));
}

export function friendlyError(error: unknown): string {
  if (error instanceof AetherError) return error.message;
  if (error instanceof Anthropic.APIConnectionError) return OFFLINE_MESSAGE;
  if (error instanceof Anthropic.AuthenticationError) return 'La API key no sirve. Revisala en Núcleo.';
  if (error instanceof Anthropic.PermissionDeniedError) return 'Tu API key no tiene permiso para este modelo.';
  if (error instanceof Anthropic.RateLimitError) return 'Me están frenando por exceso de pedidos. Esperá un toque.';
  if (error instanceof Anthropic.APIError) return `El servidor respondió con un error (${error.status ?? '?'}): ${error.message}`;
  return 'Algo se rompió de mi lado. Probá de nuevo.';
}

export async function askAether({ apiKey, model, history, data, onText, fetch: fetchImpl }: AskOptions): Promise<string> {
  const client = new Anthropic({
    apiKey,
    // La key es del propio usuario y vive solo en su dispositivo: no hay servidor intermedio.
    dangerouslyAllowBrowser: true,
    ...(fetchImpl ? { fetch: fetchImpl } : {}),
  });

  const messages = toApiMessages(history);
  // La foto de datos queda fija durante todo el turno, incluidas las vueltas con herramientas.
  const system: Anthropic.Beta.BetaTextBlockParam[] = [
    { type: 'text', text: PERSONA },
    { type: 'text', text: buildSnapshot(data) },
  ];
  // Haiku no admite reintento del lado del servidor ante un rechazo.
  const fallback = model.startsWith('claude-haiku')
    ? {}
    : { betas: ['server-side-fallback-2026-07-01' as const], fallbacks: 'default' as const };

  let text = '';
  for (let round = 0; round < MAX_TOOL_ROUNDS; round++) {
    const stream = client.beta.messages.stream({
      model,
      max_tokens: 16000,
      output_config: { effort: 'medium' },
      cache_control: { type: 'ephemeral' },
      system,
      messages,
      tools: [QUERY_TOOL],
      ...fallback,
    });
    const before = text ? `${text}\n\n` : '';
    let current = '';
    stream.on('text', (delta) => {
      current += delta;
      onText?.(before + current);
    });
    const response = await stream.finalMessage();
    if (current) text = before + current;

    if (response.stop_reason === 'refusal') {
      throw new AetherError('Con eso no puedo. Cambiá el enfoque y seguimos.');
    }
    if (response.stop_reason === 'max_tokens') return `${text}\n\n(Me quedé sin espacio. Pedime que siga.)`.trim();
    if (response.stop_reason !== 'tool_use') break;

    messages.push({ role: 'assistant', content: response.content });
    messages.push({
      role: 'user',
      content: response.content
        .filter((b) => b.type === 'tool_use')
        .map((b) => ({ type: 'tool_result' as const, tool_use_id: b.id, content: runQuery(b.input, data) })),
    });
  }

  if (!text.trim()) throw new AetherError('Me quedé en blanco. Probá de nuevo.');
  return text.trim();
}
