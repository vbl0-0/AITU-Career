import { useEffect, useState } from 'react';
import { useTheme } from '../hooks/useTheme';
import { useI18n } from '../i18n';
import { cn } from '../lib/cn';

// Shown on the sign-in pages: skills flow into the AITU emblem and end in a matching vacancy.
// The nodes are placed in percent, so they line up with the 560×300 drawing at any size.
const skills = [{ name: 'Python', y: 60 }, { name: 'SQL', y: 150 }, { name: 'Git', y: 240 }];
const SCORE = 87;
const LAST_STEP = 2;
const STEP_MS = 1100;

/** Plays once and stays on the result. With reduced motion only the result is shown. */
export default function MatchShowcase({ className }: { className?: string }) {
  const { t, number } = useI18n();
  const { theme } = useTheme();
  const [step, setStep] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches ? LAST_STEP : 0);
  useEffect(() => {
    if (step >= LAST_STEP) return;
    const timer = window.setTimeout(() => setStep(step + 1), STEP_MS);
    return () => window.clearTimeout(timer);
  }, [step]);

  const beam = (d: string) => <g key={d}>
    <path d={d} className="stroke-border" strokeWidth="1.5" />
    <path d={d} pathLength={100} strokeDasharray="100" strokeDashoffset={step >= 1 ? 0 : 100} strokeWidth="2" className={cn('stroke-primary transition-[stroke-dashoffset] duration-700', step < 1 && 'opacity-0')} />
  </g>;

  return <div data-testid="match-showcase" data-step={step} className={cn('w-full max-w-[560px]', className)}>
    <div aria-hidden="true" className="relative aspect-[560/300] w-full select-none">
      <svg viewBox="0 0 560 300" className="absolute inset-0 size-full" fill="none">
        {skills.map(({ y }) => beam(`M140 ${y} C 195 ${y}, 185 150, 230 150`))}
        {beam('M300 150 L346 150')}
      </svg>
      {skills.map(({ name, y }) => <span key={name} style={{ top: `${y / 3}%` }}
        className={cn('absolute left-0 w-1/4 -translate-y-1/2 truncate rounded-full border bg-card px-3 py-2 text-center text-[13px] font-semibold transition-colors duration-300', step >= 1 ? 'border-primary' : 'border-border')}>{name}</span>)}
      <span className="absolute left-[47.3%] top-1/2 grid aspect-square w-[15%] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-border bg-card"><img src={theme === 'dark' ? '/aitu-logo-light.png' : '/aitu-logo.png'} alt="" className="w-[64%]" /></span>
      <div className="absolute right-0 top-1/2 w-[38.2%] -translate-y-1/2 rounded-2xl border border-border bg-card p-3 shadow-lg">
        <span className="inline-block rounded-full bg-tint-mint px-2.5 py-1 text-[11px] font-semibold leading-none">{t('landing.previewLabel')}</span>
        <p className="mb-0 mt-2 text-[13px] font-bold leading-snug">Junior Backend Developer</p>
        <p className={cn('mb-0 mt-2 flex flex-wrap items-baseline gap-x-1.5 leading-none transition-opacity duration-500', step < LAST_STEP && 'opacity-0')}><strong className="text-xl font-bold">{number(SCORE)}%</strong><span className="text-[11px] text-muted-foreground">{t('common.matchLabel')}</span></p>
        <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-muted"><span className="block h-full rounded-full bg-primary transition-[width] duration-700" style={{ width: step >= LAST_STEP ? `${SCORE}%` : 0 }} /></span>
      </div>
    </div>
    <ol className="m-0 mt-8 flex list-none flex-wrap items-center gap-2 p-0 text-[13px] font-semibold">
      {[t('auth.stepProfile'), t('auth.stepMatch'), t('auth.stepPlan')].map((label, index) => <li key={label}
        className={cn('rounded-full px-3.5 py-1.5 transition-colors duration-300', step >= index ? 'bg-info text-primary-hover' : 'bg-muted text-muted-foreground')}>{index + 1}. {label}</li>)}
    </ol>
  </div>;
}
