import { createTranslator } from 'use-intl/core';
import en from '../messages/en.json';
import tr from '../messages/tr.json';

const messages = { en, tr } as const;

export const intlServerMock = {
  setRequestLocale: () => undefined,
  getTranslations: async (options?: { locale?: 'en' | 'tr' } | string) => {
    const locale = typeof options === 'object' && options.locale ? options.locale : 'en';
    return createTranslator({ locale, messages: messages[locale] });
  },
};
