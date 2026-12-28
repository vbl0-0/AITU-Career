import { useEffect, useId, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { ArrowUpRight, ChevronDown, LogOut, Moon, Route, Sun, type LucideIcon } from 'lucide-react';
import { useAuth } from '../hooks/Auth';
import { useTheme } from '../hooks/useTheme';
import { useI18n } from '../i18n';
import { cn } from '../lib/cn';

export type NavItem = [path: string, label: string, Icon: LucideIcon];

const row = 'flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-semibold text-foreground transition-colors hover:bg-muted';

/** Account button in the header. Its panel holds the portfolio links, the theme switch and sign-out. */
export default function ProfileMenu({ items, onSignOut }: { items: NavItem[]; onSignOut: () => void }) {
  const { t } = useI18n();
  const { user } = useAuth();
  const { theme, setTheme } = useTheme();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const panelId = useId();
  const dark = theme === 'dark';
  const ThemeIcon = dark ? Sun : Moon;
  const role = user?.role === 'admin' ? t('common.administrator') : t('nav.graduate');

  useEffect(() => { setOpen(false); }, [location.pathname]);
  useEffect(() => {
    if (!open) return;
    function pointer(event: PointerEvent) { if (!root.current?.contains(event.target as Node)) setOpen(false); }
    function keydown(event: KeyboardEvent) { if (event.key === 'Escape') { setOpen(false); button.current?.focus(); } }
    document.addEventListener('pointerdown', pointer);
    document.addEventListener('keydown', keydown);
    return () => { document.removeEventListener('pointerdown', pointer); document.removeEventListener('keydown', keydown); };
  }, [open]);

  return <div ref={root} className="relative hidden md:block"
    onBlur={event => { if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}>
    <button ref={button} type="button" aria-label={t('nav.profileMenu')} aria-expanded={open} aria-controls={open ? panelId : undefined} onClick={() => setOpen(value => !value)}
      className={cn('flex h-11 items-center gap-2.5 rounded-full border-0 bg-transparent py-0 pl-0.5 pr-3 text-left text-foreground transition-colors hover:bg-muted', open && 'bg-muted')}>
      <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-full bg-primary text-sm font-bold text-primary-foreground">{user?.name?.slice(0, 1).toUpperCase()}</span>
      <span className="min-w-0 leading-tight xl:hidden 2xl:block"><strong className="block max-w-40 truncate text-[13px] font-semibold">{user?.name}</strong><small className="block text-xs text-muted-foreground">{role}</small></span>
      <ChevronDown size={16} aria-hidden="true" className={cn('text-muted-foreground transition-transform', open && 'rotate-180')} />
    </button>
    {open && <div id={panelId} className="absolute right-0 top-[calc(100%+10px)] z-40 w-72 animate-[appear_.15s_ease-out] rounded-2xl border border-border bg-popover p-2 text-popover-foreground shadow-xl">
      <div className="px-3 pb-3 pt-2 leading-snug"><strong className="block truncate text-sm font-semibold">{user?.name}</strong><small className="block truncate text-xs text-muted-foreground">{user?.email ?? role}</small></div>
      <nav aria-label={t('nav.portfolio')} className="grid gap-0.5 border-0 border-t border-solid border-border pt-2">
        {items.map(([path, label, Icon]) => <NavLink key={path} to={path} onClick={() => setOpen(false)} className={({ isActive }) => cn(row, isActive && 'bg-muted')}><Icon size={17} aria-hidden="true" className="text-muted-foreground" />{label}</NavLink>)}
        <Link to="/recommendations" onClick={() => setOpen(false)} className={cn(row, 'mt-1 bg-info text-primary-hover hover:bg-info')}><Route size={17} aria-hidden="true" />{t('nav.nextStep')}<ArrowUpRight size={15} aria-hidden="true" className="ml-auto" /></Link>
      </nav>
      <div className="mt-2 grid gap-0.5 border-0 border-t border-solid border-border pt-2">
        <button type="button" onClick={() => setTheme(dark ? 'light' : 'dark')} className={cn(row, 'border-0 bg-transparent')}><ThemeIcon size={17} aria-hidden="true" className="text-muted-foreground" />{dark ? t('theme.light') : t('theme.dark')}</button>
        <button type="button" onClick={onSignOut} className={cn(row, 'border-0 bg-transparent')}><LogOut size={17} aria-hidden="true" className="text-muted-foreground" />{t('nav.logout')}</button>
      </div>
    </div>}
  </div>;
}
