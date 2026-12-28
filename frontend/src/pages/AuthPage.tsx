import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import Button from '../components/Button';
import LanguageSwitcher from '../components/LanguageSwitcher';
import { Brand } from '../components/Layout';
import MatchShowcase from '../components/MatchShowcase';
import ThemeToggle from '../components/ThemeToggle';
import { ErrorBox, Field } from '../components/UI';
import { useAuth } from '../hooks/Auth';
import { useI18n } from '../i18n';
import { api } from '../services/api';

export default function AuthPage({ register = false }: { register?: boolean }) {
  const { t } = useI18n();
  const { user, authenticate } = useAuth();
  const location = useLocation();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  // Also runs right after a successful submit and returns the user to the page they asked for.
  if (user) return <Navigate to={location.state?.from || '/dashboard'} replace />;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(''); setBusy(true);
    const form = new FormData(event.currentTarget);
    // The API rejects unknown fields, so the request lists exactly what it accepts.
    const credentials = { email: form.get('email'), password: form.get('password') };
    try { authenticate(await api(register ? '/auth/register' : '/auth/login', { method: 'POST', body: register ? { name: form.get('name'), ...credentials } : credentials })); }
    catch (err) { setError(err instanceof Error ? err.message : 'errors.request'); } finally { setBusy(false); }
  }

  return <div className="grid min-h-screen bg-background text-foreground lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
    <aside className="hidden flex-col border-0 border-r border-solid border-border bg-card p-10 lg:flex xl:p-14">
      <Brand />
      <div className="my-auto max-w-[560px] py-10">
        <p className="m-0 text-[clamp(32px,3.3vw,50px)] font-bold leading-[1.08] tracking-[-0.04em]">{t('auth.chapter')}<br />{t('auth.starts')} <span className="text-primary">{t('auth.withYou')}</span></p>
        <p className="mb-0 mt-4 max-w-md text-base leading-relaxed text-muted-foreground">{t('auth.promise')}</p>
        <MatchShowcase className="mt-10" />
      </div>
    </aside>
    <main className="flex min-w-0 flex-col px-4 py-5 sm:px-10 lg:px-14">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link to="/" className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-foreground"><ArrowLeft size={16} aria-hidden="true" />{t('auth.home')}</Link>
        <div className="flex items-center gap-2"><LanguageSwitcher /><ThemeToggle /></div>
      </div>
      <div className="mx-auto my-auto w-full max-w-[420px] py-10">
        <div className="mb-8 lg:hidden"><Brand /></div>
        <h1 className="m-0 text-[clamp(28px,3vw,38px)] font-bold leading-tight tracking-[-0.035em]">{register ? t('auth.createTitle') : t('auth.welcome')}</h1>
        <p className="mb-8 mt-2 text-[15px] leading-relaxed text-muted-foreground">{register ? t('auth.createDescription') : t('auth.loginDescription')}</p>
        {error && <ErrorBox message={error} />}
        <form onSubmit={submit} className="[&_input]:min-h-12 [&_input]:rounded-xl [&_input]:px-4 [&_input]:text-base [&_label]:text-sm">
          {register && <Field label={t('common.fullName')}><input name="name" autoComplete="name" placeholder={t('auth.namePlaceholder')} required minLength={2} maxLength={150} /></Field>}
          <Field label={t('common.email')}><input type="email" name="email" placeholder="you@aitu.edu.kz" autoComplete="email" required maxLength={254} /></Field>
          <Field label={t('auth.password')}><input type="password" name="password" autoComplete={register ? 'new-password' : 'current-password'} required minLength={register ? 10 : 1} maxLength={128} placeholder={register ? t('auth.passwordHint') : t('auth.passwordPlaceholder')} /></Field>
          <Button type="submit" size="lg" disabled={busy} className="mt-2 w-full rounded-full">{busy ? t('auth.wait') : register ? t('auth.register') : t('auth.login')}<ArrowRight size={18} aria-hidden="true" /></Button>
        </form>
        <p className="mb-0 mt-6 text-center text-sm leading-relaxed text-muted-foreground">{register ? t('auth.haveAccount') : t('auth.noAccount')} <Link className="font-semibold text-foreground underline underline-offset-4" to={register ? '/login' : '/register'} onClick={() => setError('')}>{register ? t('auth.login') : t('auth.signUp')}</Link></p>
        {!register && <div className="mt-8 rounded-2xl border border-border bg-tint-blue p-5 text-sm leading-relaxed"><strong>{t('auth.demo')}</strong><p className="m-0 mt-1">student.demo@aitu.edu.kz</p><p className="m-0 mt-1 text-xs text-muted-foreground">{t('auth.demoHint')}</p></div>}
      </div>
    </main>
  </div>;
}
