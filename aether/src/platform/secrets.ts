import * as SecureStore from 'expo-secure-store';

const KEY = 'aether.anthropicKey';

export const getApiKey = () => SecureStore.getItemAsync(KEY);
export const saveApiKey = (value: string) => SecureStore.setItemAsync(KEY, value);
export const deleteApiKey = () => SecureStore.deleteItemAsync(KEY);
