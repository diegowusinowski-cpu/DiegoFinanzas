import { describe, expect, it } from 'vitest';

import { OFFLINE_MESSAGE, askAether, friendlyError, toApiMessages } from '../src/ai/aether';
import { fakeApi, textReply, toolReply } from './fakeApi';

const data = {
  movements: [{ id: '1', type: 'expense' as const, amount: 500000, categoryId: null, date: '2025-01-10', note: 'viejo', tags: [], createdAt: '' }],
  categories: [],
  goal: 0,
  today: '2026-03-21',
};
const user = (content: string) => ({ id: content, role: 'user' as const, content, createdAt: '' });
const base = { apiKey: 'test', model: 'claude-opus-5-6', history: [user('¿cuánto gasté en 2025?')], data };

describe('chat', () => {
  it('ejecuta la herramienta con los datos locales y devuelve la respuesta', async () => {
    const api = fakeApi([toolReply('consultar_movimientos', { desde: '2025-01-01', hasta: '2025-12-31' }), textReply('Cinco lucas.')]);
    const partials: string[] = [];
    await expect(askAether({ ...base, fetch: api.fetch, onText: (t) => partials.push(t) })).resolves.toBe('Cinco lucas.');
    expect(partials.at(-1)).toBe('Cinco lucas.');

    const [first, second] = api.requests;
    expect(first!.body.fallbacks).toBe('default');
    expect(first!.headers.get('anthropic-beta')).toContain('server-side-fallback-2026-07-01');
    expect(first!.body.system[1].text).toContain('2025-01-10 Gasto $5.000');
    // La segunda vuelta repite el prefijo intacto y devuelve el resultado de la herramienta.
    expect(second!.body.system).toEqual(first!.body.system);
    expect(second!.body.messages[2].content[0]).toMatchObject({ type: 'tool_result', tool_use_id: 'toolu_1' });
    expect(second!.body.messages[2].content[0].content).toContain('1 movimientos. Ingresos $0, gastos $5.000');
  });

  it('no pide fallback con Haiku', async () => {
    const api = fakeApi([textReply('ok')]);
    await askAether({ ...base, model: 'claude-haiku-5-5', fetch: api.fetch });
    expect(api.requests[0]!.body.fallbacks).toBeUndefined();
  });

  it('avisa que necesita conexión si la red falla', async () => {
    const offline = (async () => {
      throw new TypeError('Network request failed');
    }) as typeof fetch;
    const error = await askAether({ ...base, fetch: offline }).catch((e: unknown) => e);
    expect(friendlyError(error)).toBe(OFFLINE_MESSAGE);
  }, 20_000);

  it('el historial enviado empieza por el usuario', () => {
    const msgs = toApiMessages([{ id: 'a', role: 'assistant', content: 'hola', createdAt: '' }, user('che')]);
    expect(msgs).toEqual([{ role: 'user', content: 'che' }]);
  });
});
