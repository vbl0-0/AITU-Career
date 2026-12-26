import { Globe2 } from 'lucide-react';
import { languages, useI18n } from '../i18n';
import Select from './Select';

export default function LanguageSwitcher() {
  const { t, i18n } = useI18n();
  return <div className="language-switcher"><Globe2 size={17} aria-hidden="true" />
    <Select aria-label={t('language.select')} value={i18n.resolvedLanguage || 'en'} onChange={event => void i18n.changeLanguage(event.target.value)}
      triggerClassName="min-h-9 gap-1 border-0 bg-transparent px-0 py-1 font-semibold focus-visible:outline-none">
      {languages.map(language => <option value={language.code} lang={language.code} key={language.code}>{language.name}</option>)}
    </Select>
  </div>;
}
