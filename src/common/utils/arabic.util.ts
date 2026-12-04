// الأحرف مكتوبة بأكواد يونيكود حتى لا تضيع الرموز الخفية عند النسخ
// أ إ آ ى ة ؤ ئ  ←  ا ا ا ي ه و ي   ثم التشكيل والتطويل تُحذف
export const ARABIC_FROM =
  '\u0623\u0625\u0622\u0649\u0629\u0624\u0626' +
  '\u064B\u064C\u064D\u064E\u064F\u0650\u0651\u0652\u0640';
export const ARABIC_TO = '\u0627\u0627\u0627\u064A\u0647\u0648\u064A';

export function normalizeArabic(input: string): string {
  let out = '';
  for (const ch of input.toLowerCase()) {
    const i = ARABIC_FROM.indexOf(ch);
    if (i === -1) out += ch;
    else if (i < ARABIC_TO.length) out += ARABIC_TO[i];
    // الباقي (تشكيل/تطويل) يُحذف
  }
  return out.replace(/\s+/g, ' ').trim();
}