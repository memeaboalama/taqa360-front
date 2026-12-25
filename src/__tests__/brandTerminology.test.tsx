import { beforeAll, describe, expect, it } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { LanguageProvider, useLanguage } from '../app/providers/LanguageProvider';
import { APP_BRAND } from '../core/config/brand';

beforeAll(() => {
  (globalThis as any).localStorage = {
    language: 'en',
    getItem() { return this.language; },
    setItem(_key: string, value: string) { this.language = value; },
  };
});

const TranslationProbe: React.FC = () => {
  const { t } = useLanguage();
  return <>{t('reports.subtitle')} | {t('taskDetail.specialist')}</>;
};

const renderTranslations = (language: 'ar' | 'en') => {
  localStorage.setItem('app_lang', language);
  return renderToStaticMarkup(
    <LanguageProvider>
      <TranslationProbe />
    </LanguageProvider>
  );
};

describe('brand terminology', () => {
  it('uses specialist terminology in Taqa and preserves Huloolcom wording', () => {
    const html = renderTranslations('en');

    if (APP_BRAND === 'taqa360') {
      expect(html).toContain('specialist');
      expect(html).not.toContain('educator');
    } else {
      expect(html).toContain('educator');
      expect(html).toContain('Specialist');
    }
  });

  it('uses the Arabic specialist label for task creators', () => {
    expect(renderTranslations('ar')).toContain('متخصص');
  });
});
