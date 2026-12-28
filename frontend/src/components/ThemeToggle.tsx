import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../hooks/useTheme';
import { useI18n } from '../i18n';

export default function ThemeToggle() {
  const { t } = useI18n();
  const { theme, setTheme } = useTheme();
  const dark = theme === 'dark';
  const label = dark ? t('theme.light') : t('theme.dark');
  const Icon = dark ? Sun : Moon;
  return <button type="button" className="icon-button size-11 shrink-0 rounded-full" aria-label={label} title={label} onClick={() => setTheme(dark ? 'light' : 'dark')}><Icon size={18} aria-hidden="true" /></button>;
}
