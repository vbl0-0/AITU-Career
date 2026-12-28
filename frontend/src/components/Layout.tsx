import { useI18n } from '../i18n';
import { useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, Link, useLocation } from 'react-router-dom';
import { ArrowUpRight, LayoutDashboard, UserRound, Layers, FolderGit2, Award, BriefcaseBusiness, Search, Route, Bookmark, ShieldCheck, LogOut, Menu, X } from 'lucide-react';
import { useAuth } from '../hooks/Auth';
import { useTheme } from '../hooks/useTheme';
import { cn } from '../lib/cn';
import Button from './Button';
import LanguageSwitcher from './LanguageSwitcher';
import ProfileMenu, { type NavItem } from './ProfileMenu';
import ThemeToggle from './ThemeToggle';

export const pageContainer = 'mx-auto w-full max-w-[1400px] px-4 sm:px-6 lg:px-10';
const MOBILE_QUERY = '(max-width: 1279px)'; // Keep in step with the xl: classes below.

/** `light` is for dark backgrounds in either theme. `compact` shows only the logo on phones. */
export function Brand({ light = false, compact = false }: { light?: boolean; compact?: boolean }) {
  const { theme } = useTheme();
  return <Link to="/" className={cn('brand shrink-0 whitespace-nowrap', light && 'light')}>
    <img className="brand-symbol" src={light || theme === 'dark' ? '/aitu-logo-light.png' : '/aitu-logo.png'} alt="" width={40} height={40} />
    <span className={cn(compact && 'max-sm:sr-only')}>AITU<span className="brand-thin"> Career</span><small>Astana IT University</small></span>
  </Link>;
}

export default function Layout() {
  const { t, message: translateMessage } = useI18n();
  const { user, logout } = useAuth();
  const main: NavItem[] = [
    ['/dashboard', t('nav.overview'), LayoutDashboard], ['/jobs', t('common.jobs'), Search],
    ['/saved', t('nav.saved'), Bookmark], ['/recommendations', t('common.careerPlan'), Route],
  ];
  const portfolio: NavItem[] = [
    ['/profile', t('common.profile'), UserRound], ['/skills', t('common.skills'), Layers], ['/projects', t('common.projects'), FolderGit2],
    ['/certificates', t('common.certificates'), Award], ['/experience', t('common.experience'), BriefcaseBusiness],
  ];
  const admin: NavItem[] = user?.role === 'admin' ? [['/admin', t('common.admin'), ShieldCheck]] : [];
  const groups = [
    { label: t('nav.workspace'), items: main }, { label: t('nav.portfolio'), items: portfolio },
    ...(admin.length ? [{ label: t('nav.management'), items: admin }] : []),
  ];

  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [mobile, setMobile] = useState(() => window.matchMedia(MOBILE_QUERY).matches);
  const [error, setError] = useState('');
  const drawer = useRef<HTMLElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const drawerOpen = mobile && open;

  useEffect(() => {
    const media = window.matchMedia(MOBILE_QUERY);
    const change = () => { setMobile(media.matches); if (!media.matches) setOpen(false); };
    media.addEventListener('change', change);
    return () => media.removeEventListener('change', change);
  }, []);
  useEffect(() => { setOpen(false); }, [location.pathname]);
  useEffect(() => {
    if (!drawerOpen) return;
    const previousOverflow = document.body.style.overflow;
    const opener = menuButton.current;
    document.body.style.overflow = 'hidden';
    closeButton.current?.focus();
    function keydown(event: KeyboardEvent) {
      if (event.key === 'Escape') { event.preventDefault(); setOpen(false); }
      if (event.key !== 'Tab') return;
      const items = drawer.current?.querySelectorAll<HTMLElement>('a[href], button:not([disabled])');
      if (!items?.length) return;
      const first = items[0], last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
    document.addEventListener('keydown', keydown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', keydown);
      opener?.focus();
    };
  }, [drawerOpen]);

  async function signOut() { try { await logout(); } catch (err: any) { setError(err.message); } }

  const topLink = ({ isActive }: { isActive: boolean }) => cn('inline-flex h-10 items-center whitespace-nowrap rounded-full px-3.5 text-sm font-semibold transition-colors',
    isActive ? 'bg-info text-primary-hover' : 'text-muted-foreground hover:bg-muted hover:text-foreground');
  const drawerLink = ({ isActive }: { isActive: boolean }) => cn('flex min-h-11 items-center gap-3 rounded-xl px-3 text-[15px] font-semibold transition-colors',
    isActive ? 'bg-info text-primary-hover' : 'text-foreground hover:bg-muted');

  return <>
    <div className="flex min-h-screen flex-col bg-background text-foreground" inert={drawerOpen}>
      <a className="skip-link" href="#main-content">{t('nav.skip')}</a>
      <header className="border-0 border-b border-solid border-border bg-card">
        <div className={cn(pageContainer, 'flex h-[72px] items-center gap-3 xl:gap-6')}>
          <Brand compact />
          <nav aria-label={t('nav.mainNavigation')} className="hidden items-center gap-0.5 xl:flex">
            {[...main, ...admin].map(([path, label]) => <NavLink key={path} to={path} className={topLink}>{label}</NavLink>)}
          </nav>
          <div className="ml-auto flex min-w-0 items-center gap-2">
            <LanguageSwitcher />
            <ProfileMenu items={portfolio} onSignOut={signOut} />
            <Button ref={menuButton} variant="secondary" size="icon" className="rounded-full xl:hidden" aria-label={t('nav.openMenu')} aria-expanded={drawerOpen} aria-controls={drawerOpen ? 'career-navigation' : undefined} onClick={() => setOpen(true)}><Menu size={19} aria-hidden="true" /></Button>
          </div>
        </div>
      </header>
      {error && <div className={cn(pageContainer, 'pt-4')}><div role="alert" className="error">{translateMessage(error)}</div></div>}
      <main id="main-content" tabIndex={-1} className={cn(pageContainer, 'flex-1 pb-14 pt-8 outline-none')}><Outlet /></main>
      <footer className={pageContainer}><div className="flex flex-wrap justify-between gap-3 border-0 border-t border-solid border-border py-6 text-xs text-muted-foreground"><span>{t('nav.footer')}</span><span>{t('nav.madeFor')}</span></div></footer>
    </div>

    {drawerOpen && <div className="fixed inset-0 z-50">
      <div aria-hidden="true" className="absolute inset-0 bg-black/55" onClick={() => setOpen(false)} />
      <aside id="career-navigation" ref={drawer} role="dialog" aria-modal="true" aria-label={t('nav.navigation')}
        className="absolute inset-y-0 left-0 flex w-80 max-w-[calc(100vw-44px)] animate-[appear_.2s_ease-out] flex-col overflow-y-auto bg-card p-5 text-foreground shadow-2xl">
        <div className="mb-6 flex items-center justify-between gap-3"><Brand /><Button ref={closeButton} variant="ghost" size="icon" className="rounded-full" onClick={() => setOpen(false)} aria-label={t('nav.closeMenu')}><X size={19} aria-hidden="true" /></Button></div>
        <nav aria-label={t('nav.mainNavigation')} className="grid gap-5">
          {groups.map(group => <div key={group.label} className="grid gap-0.5">
            <p className="m-0 mb-1 px-3 text-xs font-medium text-muted-foreground">{group.label}</p>
            {group.items.map(([path, label, Icon]) => <NavLink key={path} to={path} onClick={() => setOpen(false)} className={drawerLink}><Icon size={18} aria-hidden="true" />{label}</NavLink>)}
          </div>)}
        </nav>
        <div className="mb-5 mt-6 flex items-center gap-2 md:hidden"><ThemeToggle /><Button variant="secondary" className="rounded-full" onClick={signOut}><LogOut size={16} aria-hidden="true" />{t('nav.logout')}</Button></div>
        <Link to="/recommendations" onClick={() => setOpen(false)} className="mt-auto flex min-h-12 items-center gap-2 rounded-xl bg-info px-4 text-sm font-semibold text-primary-hover"><Route size={17} aria-hidden="true" />{t('nav.nextStep')}<ArrowUpRight size={15} aria-hidden="true" className="ml-auto" /></Link>
      </aside>
    </div>}
  </>;
}
