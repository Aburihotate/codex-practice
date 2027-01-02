import { getDocumentAsync } from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import { printToFileAsync } from 'expo-print';
import { shareAsync } from 'expo-sharing';
import { Platform } from 'react-native';

export type Shared = 'shared' | 'copied' | 'failed';
const web = Platform.OS === 'web';
const copy = async (text: string): Promise<Shared> => { await navigator.clipboard.writeText(text); return 'copied'; };
const put = (name: string) => { const f = new File(Paths.cache, name); if (f.exists) f.delete(); return f; };
/** 渡し終えたら、共有のために作った写しを端末に残さない */
const hand = async (f: File, mimeType: string, UTI: string): Promise<Shared> => { try { await shareAsync(f.uri, { mimeType, UTI }); return 'shared'; } finally { if (f.exists) f.delete(); } };

/** CSVのファイルを共有シートに渡す。Webプレビューではクリップボードにコピーする */
export async function shareCsv(name: string, text: string): Promise<Shared> {
  try {
    if (web) return await copy(text);
    const f = put(name);
    f.create(); f.write('\uFEFF' + text); // 先頭の印は、表計算ソフトで文字化けさせないため
    return await hand(f, 'text/csv', 'public.comma-separated-values-text');
  } catch { return 'failed'; }
}
/** 紙のまとめをPDFにして共有シートに渡す。Webプレビューでは文章をコピーする */
export async function sharePdf(name: string, html: string, text: string): Promise<Shared> {
  try {
    if (web) return await copy(text);
    const made = new File((await printToFileAsync({ html, width: 595, height: 842 })).uri), f = put(name);
    await made.move(f);
    return await hand(new File(Paths.cache, name), 'application/pdf', 'com.adobe.pdf');
  } catch { return 'failed'; }
}
/** 読み込むファイルを選ぶ。選ばなければnull */
export async function pickText(): Promise<string | null> {
  const r = await getDocumentAsync({ type: ['text/csv', 'text/comma-separated-values', 'text/plain', 'application/vnd.ms-excel'], copyToCacheDirectory: true });
  const a = r.canceled ? undefined : r.assets[0];
  if (!a) return null;
  if (web) return (await fetch(a.uri)).text();
  const f = new File(a.uri);
  try { return await f.text(); } finally { if (f.exists) f.delete(); }
}
