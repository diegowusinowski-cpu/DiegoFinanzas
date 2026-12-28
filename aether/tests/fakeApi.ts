/** Imita las respuestas en streaming de la API de mensajes, sin red ni key. */
type Block = { type: 'text'; text: string } | { type: 'tool_use'; id: string; name: string; input: unknown };

export function sse(block: Block, stopReason: string): string {
  const events: [string, unknown][] = [
    ['message_start', { message: { id: 'msg_1', type: 'message', role: 'assistant', model: 'claude-opus-5-6', content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: 1, output_tokens: 1 } } }],
    ['content_block_start', { index: 0, content_block: block.type === 'text' ? { type: 'text', text: '' } : { ...block, input: {} } }],
    ['content_block_delta', { index: 0, delta: block.type === 'text' ? { type: 'text_delta', text: block.text } : { type: 'input_json_delta', partial_json: JSON.stringify(block.input) } }],
    ['content_block_stop', { index: 0 }],
    ['message_delta', { delta: { stop_reason: stopReason, stop_sequence: null }, usage: { output_tokens: 5 } }],
    ['message_stop', {}],
  ];
  return events.map(([type, data]) => `event: ${type}\ndata: ${JSON.stringify({ type, ...(data as object) })}\n\n`).join('');
}

export const textReply = (text: string) => sse({ type: 'text', text }, 'end_turn');
export const toolReply = (name: string, input: unknown) => sse({ type: 'tool_use', id: 'toolu_1', name, input }, 'tool_use');

export function fakeApi(replies: string[]) {
  const requests: { body: any; headers: Headers }[] = [];
  const fetch = (async (_url: unknown, init?: RequestInit) => {
    requests.push({ body: JSON.parse(String(init?.body)), headers: new Headers(init?.headers) });
    return new Response(replies.shift() ?? '', { headers: { 'content-type': 'text/event-stream' } });
  }) as typeof globalThis.fetch;
  return { fetch, requests };
}
