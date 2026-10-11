import { z } from 'zod';

const requiredText = z.string().trim().min(1);

export const localizedTextSchema = z.object({ tr: requiredText, en: requiredText });
export type LocalizedText = z.infer<typeof localizedTextSchema>;
export type TextLanguage = keyof LocalizedText;

export function pickLocalized(text: LocalizedText, language: TextLanguage): string {
  return text[language];
}
