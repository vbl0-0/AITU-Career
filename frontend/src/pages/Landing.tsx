import { ArrowRight, GraduationCap, Layers, MapPin, Target } from 'lucide-react';
import { Link } from 'react-router-dom';
import Button from '../components/Button';
import LanguageSwitcher from '../components/LanguageSwitcher';
import { Brand, pageContainer } from '../components/Layout';
import ThemeToggle from '../components/ThemeToggle';
import { Score, Tags } from '../components/UI';
import { useAuth } from '../hooks/Auth';
import { useI18n } from '../i18n';
import { cn } from '../lib/cn';

/** Decorative sample of a match, not a real vacancy. */
function ExampleMatch({ title, company, tags, score, className, tint }: { title: string; company: string; tags: string[]; score: number; className?: string; tint: string }) {
  const { t, enumLabel } = useI18n();
  return <div className={cn('w-full max-w-[340px] rounded-3xl border border-border bg-card p-2 shadow-lg', className)}>
    <div className={cn('rounded-2xl p-4', tint)}>
      <span className="inline-block rounded-full bg-card px-3 py-1 text-xs font-semibold">{t('landing.previewLabel')}</span>
      <p className="mb-0 mt-4 text-[13px] leading-normal text-muted-foreground">{company}</p>
      <p className="mb-4 mt-0.5 text-lg font-bold leading-snug tracking-tight">{title}</p>
      <Tags items={tags} />
    </div>
    <div className="flex items-center gap-2 px-3 py-3 text-[13px] text-muted-foreground"><Score value={score} />{t('common.matchLabel')}<span className="ml-auto inline-flex items-center gap-1"><MapPin size={13} />{enumLabel('Astana')}</span></div>
  </div>;
}

export default function Landing() {
  const { t } = useI18n();
  const { user } = useAuth();
  const steps = [
    { title: t('landing.about'), text: t('landing.aboutDescription'), Icon: GraduationCap, tint: 'bg-tint-blue' },
    { title: t('landing.direction'), text: t('landing.directionDescription'), Icon: Layers, tint: 'bg-tint-mint' },
    { title: t('landing.next'), text: t('landing.nextDescription'), Icon: Target, tint: 'bg-tint-lilac' },
  ];
  return <div className="min-h-screen bg-background text-foreground">
    <header className="bg-card">
      <div className={cn(pageContainer, 'flex h-[76px] items-center gap-1.5 sm:gap-2')}>
        <Brand compact />
        <nav aria-label={t('nav.mainNavigation')} className="ml-6 hidden md:block"><a className="inline-flex h-10 items-center rounded-full px-4 text-sm font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground" href="#how">{t('landing.how')}</a></nav>
        <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
          <span className="contents max-[379px]:hidden"><ThemeToggle /></span>
          <LanguageSwitcher />
          <Button asChild className="rounded-full px-3.5 sm:px-5"><Link to={user ? '/dashboard' : '/login'}>{user ? t('nav.overview') : t('auth.login')}</Link></Button>
        </div>
      </div>
    </header>
    <main>
      <div className="border-0 border-b border-solid border-border bg-card">
        <section className={cn(pageContainer, 'grid items-center gap-12 pb-16 pt-10 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:pb-24 lg:pt-16')}>
          <div className="min-w-0">
            <p className="m-0 flex items-center gap-2 text-sm font-medium leading-normal text-muted-foreground"><GraduationCap size={17} aria-hidden="true" />{t('landing.community')}</p>
            <h1 className="mb-0 mt-5 text-[clamp(34px,5.4vw,72px)] font-bold leading-[1.06] tracking-[-0.04em]">
              <span className="block">{t('landing.skills')} </span><span className="block">{t('landing.opportunities')} </span><span className="block text-primary">{t('landing.career')}</span>
            </h1>
            <p className="mb-0 mt-6 max-w-[52ch] text-[17px] leading-relaxed text-muted-foreground">{t('landing.description')}</p>
            <div className="mt-8 flex flex-wrap items-center gap-2">
              <Button asChild size="lg" className="rounded-full"><Link to={user ? '/dashboard' : '/register'}>{user ? t('nav.workspace') : t('landing.start')}<ArrowRight size={18} aria-hidden="true" /></Link></Button>
              <Button asChild size="lg" variant="ghost" className="rounded-full"><a href="#how">{t('landing.more')}</a></Button>
            </div>
          </div>
          <div aria-hidden="true" className="mx-auto hidden w-full max-w-[460px] gap-4 sm:grid">
            <ExampleMatch tint="bg-tint-peach" company="Steppe Digital" title="Junior Backend Developer" tags={['Python', 'Git', 'SQL']} score={80} />
            <ExampleMatch className="justify-self-end" tint="bg-tint-mint" company="Qala Systems" title="Frontend Intern" tags={['React', 'TypeScript']} score={64} />
          </div>
        </section>
      </div>
      <section id="how" className={cn(pageContainer, 'scroll-mt-4 py-16 lg:py-20')}>
        <h2 className="m-0 max-w-2xl text-[clamp(26px,3.4vw,42px)] font-bold leading-tight tracking-[-0.03em]">{t('landing.startSkills')}</h2>
        <ol className="m-0 mt-9 grid list-none gap-4 p-0 md:grid-cols-3">
          {steps.map(({ title, text, Icon, tint }, index) => <li key={title} className={cn('rounded-3xl border border-border p-6 lg:p-7', tint)}>
            <div aria-hidden="true" className="flex items-center justify-between"><span className="grid size-12 place-items-center rounded-2xl bg-card"><Icon size={22} /></span><span className="text-4xl font-bold tracking-tight text-foreground/20">{index + 1}</span></div>
            <h3 className="mb-2 mt-7 text-xl font-bold">{title}</h3>
            <p className="m-0 text-[15px] leading-relaxed text-muted-foreground">{text}</p>
          </li>)}
        </ol>
      </section>
      <section className={cn(pageContainer, 'pb-16 lg:pb-20')}>
        <div className="flex flex-col items-start justify-between gap-7 rounded-3xl border border-border bg-card p-7 sm:p-10 lg:flex-row lg:items-center">
          <div className="max-w-2xl"><h2 className="m-0 text-[clamp(24px,3vw,36px)] font-bold leading-tight tracking-[-0.03em]">{t('landing.clarity')}</h2><p className="mb-0 mt-3 text-base leading-relaxed text-muted-foreground">{t('landing.ctaDescription')}</p></div>
          <Button asChild size="lg" className="rounded-full"><Link to={user ? '/jobs' : '/register'}>{user ? t('landing.explore') : t('auth.register')}<ArrowRight size={18} aria-hidden="true" /></Link></Button>
        </div>
      </section>
    </main>
    <footer className={pageContainer}><div className="flex flex-wrap items-center justify-between gap-4 border-0 border-t border-solid border-border py-7 text-sm text-muted-foreground"><Brand /><span>{t('landing.footer')}</span></div></footer>
  </div>;
}
