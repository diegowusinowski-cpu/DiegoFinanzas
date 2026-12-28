// La versión web es solo para vista previa: no hay llavero seguro en el navegador.
const KEY = 'aether.anthropicKey';

export const getApiKey = async () => globalThis.localStorage?.getItem(KEY) ?? null;
export const saveApiKey = async (value: string) => globalThis.localStorage?.setItem(KEY, value);
export const deleteApiKey = async () => globalThis.localStorage?.removeItem(KEY);
