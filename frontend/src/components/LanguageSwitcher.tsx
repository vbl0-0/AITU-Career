import { Globe2 } from 'lucide-react';
import { languages, useI18n } from '../i18n';
import { cn } from '../lib/cn';
import Select from './Select';

export default function LanguageSwitcher({ className }: { className?: string }) {
  const { t, i18n } = useI18n();
  return <div className={cn('language-switcher', className)}><Globe2 size={17} aria-hidden="true" />
    <Select aria-label={t('language.select')} value={i18n.resolvedLanguage || 'en'} onChange={event => void i18n.changeLanguage(event.target.value)}
      triggerClassName="min-h-[42px] gap-1.5 rounded-full border-0 bg-transparent py-0 pl-9 pr-3 text-[13px] font-semibold focus-visible:outline-none">
      {languages.map(language => <option value={language.code} lang={language.code} key={language.code}>{language.name}</option>)}
    </Select>
  </div>;
}
