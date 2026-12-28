import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';

/** Devuelve el contenido del archivo elegido, o null si se canceló. */
export async function pickTextFile(): Promise<string | null> {
  // Android no siempre reconoce el tipo de un .json: se acepta cualquiera y se valida el contenido.
  const result = await DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true });
  const asset = result.canceled ? undefined : result.assets[0];
  return asset ? new File(asset.uri).text() : null;
}
