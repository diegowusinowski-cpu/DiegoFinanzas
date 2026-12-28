import * as DocumentPicker from 'expo-document-picker';

export async function pickTextFile(): Promise<string | null> {
  const result = await DocumentPicker.getDocumentAsync({ type: 'application/json' });
  const file = result.canceled ? undefined : result.assets[0]?.file;
  return file ? file.text() : null;
}
