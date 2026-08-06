import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

/**
 * API nova de `expo-file-system` (SDK 54+): `File`/`Paths` em vez de
 * `writeAsStringAsync`/`readAsStringAsync`, que agora vivem em `expo-file-system/legacy`.
 */

const CSV_MIME_TYPES = [
  'text/csv',
  'text/comma-separated-values',
  'application/csv',
  'application/vnd.ms-excel',
  'text/plain'
];

/** Grava no cache e abre a folha de compartilhamento. Devolve false se o usuario cancelar. */
export async function shareTextFile(
  fileName: string,
  content: string,
  dialogTitle: string
): Promise<boolean> {
  const file = new File(Paths.cache, fileName);
  if (file.exists) file.delete();
  file.create();
  file.write(content);

  if (!(await Sharing.isAvailableAsync())) {
    throw new Error(`Compartilhamento indisponível neste aparelho. Arquivo salvo em ${file.uri}`);
  }

  await Sharing.shareAsync(file.uri, {
    mimeType: 'text/csv',
    dialogTitle,
    UTI: 'public.comma-separated-values-text'
  });
  return true;
}

/** Abre o seletor de arquivos e devolve o texto do CSV, ou null se o usuario cancelar. */
export async function pickTextFile(): Promise<string | null> {
  const result = await DocumentPicker.getDocumentAsync({
    type: CSV_MIME_TYPES,
    copyToCacheDirectory: true,
    multiple: false
  });

  if (result.canceled || !result.assets?.length) return null;
  return new File(result.assets[0].uri).text();
}
