import { useI18n } from '../i18n';
import { cloneElement, isValidElement, useId, type ReactNode } from 'react';
import { AlertCircle, Bookmark, BookmarkCheck, Check, Inbox, LoaderCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';
import { useState } from 'react';
import { cn } from '../lib/cn';
import Button from './Button';

export function PageTitle({ eyebrow, title, description, action }: { eyebrow?: string; title: string; description?: string; action?: ReactNode }) {
  return <div className="page-title"><div>{eyebrow && <p className="eyebrow">{eyebrow}</p>}<h1>{title}</h1>{description && <p className="muted">{description}</p>}</div>{action}</div>;
}
export function Loading() {
  const { t } = useI18n(); return <div className="loading" role="status"><LoaderCircle className="spin" size={25} /> {t('common.loading')}</div>; }
export function ErrorBox({ message, retry }: { message: string; retry?: () => void }) {
  const { t, message: translateMessage } = useI18n();
  return <div className="error" role="alert"><AlertCircle size={18} aria-hidden="true" className="shrink-0" /><span>{translateMessage(message)}</span>{retry && <Button type="button" variant="secondary" size="sm" className="ml-auto" onClick={retry}>{t('common.retry')}</Button>}</div>;
}
export function Empty({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return <div className="empty"><Inbox size={28} aria-hidden="true" /><h3>{title}</h3>{description && <p className="muted">{description}</p>}{action}</div>;
}
export function Score({ value, large = false }: { value: number | null; large?: boolean }) {
  const { number } = useI18n();
  return <span className={`score ${large ? 'large' : ''} ${(value ?? 0) >= 70 ? 'good' : (value ?? 0) >= 40 ? 'medium' : 'low'}`}>{value === null ? '—' : `${number(Math.round(value))}%`}</span>;
}
export function Ring({ value, label }: { value: number; label?: string }) {
  const { t, number } = useI18n();
  label ||= t('common.readinessLabel');
  return <div className="ring" role="img" aria-label={`${number(Math.round(value))}% ${label}`}><svg viewBox="0 0 180 180"><circle cx="90" cy="90" r="73" className="ring-track" /><circle cx="90" cy="90" r="73" className="ring-fill" strokeDasharray={`${Math.max(0, Math.min(100, value)) * 4.5867} 458.67`} /></svg><div><strong>{number(Math.round(value))}<small>%</small></strong><span>{label}</span></div></div>;
}
export function Tags({ items, tone = '' }: { items: string[]; tone?: string }) { return <div className="tags">{items.map(item => <span className={`tag ${tone}`} key={item}>{item}</span>)}</div>; }
export function SaveButton({ id, saved, onChange }: { id: number; saved: boolean; onChange?: () => void }) {
  const { t, message: translateMessage } = useI18n();
  const [value, setValue] = useState(saved);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function toggle() {
    setBusy(true); setError('');
    try { await api(`/saved-jobs/${id}`, { method: value ? 'DELETE' : 'POST' }); setValue(!value); onChange?.(); }
    catch (error: unknown) { setError(error instanceof Error ? error.message : 'errors.request'); } finally { setBusy(false); }
  }
  return <div className="save-job-control relative z-[2] shrink-0"><button type="button" className={cn('icon-button', value && 'selected')} aria-label={value ? t('common.unsaveJob') : t('common.saveJob')} onClick={toggle} disabled={busy}>{busy ? <LoaderCircle className="spin" size={18} /> : value ? <BookmarkCheck size={19} /> : <Bookmark size={19} />}</button>{error && <span role="alert" className="small-error">{translateMessage(error)}</span>}</div>;
}
type JobCardData = {
  id: number;
  title: string;
  company: string;
  location?: string;
  saved?: boolean;
  experience_level?: string;
  employment_type?: string;
  skills?: { name: string; required: boolean }[];
  score?: number | null;
  salary_min?: number | null;
  salary_max?: number | null;
  currency?: string;
  is_active?: boolean;
  is_demo?: boolean;
  source?: string;
  source_url?: string | null;
};

/** The title link stretches over the whole card; the save button and the source link sit above it. */
export function JobCard({ job, onChange }: { job: JobCardData; onChange?: () => void }) {
  const { t, number, enumLabel } = useI18n();
  const skills = job.skills?.filter(skill => skill.required).slice(0, 4).map(skill => skill.name) ?? [];
  const bound = (value?: number | null) => value == null ? '…' : number(value);
  const salary = job.salary_min == null && job.salary_max == null ? null : `${bound(job.salary_min)}–${bound(job.salary_max)} ${job.currency ?? ''}`;
  const original = job.source === 'hh' ? job.source_url : null;
  return <article className="job-card relative isolate flex min-w-0 flex-col rounded-xl border border-border bg-card p-5 transition-[border-color,box-shadow] duration-200 [overflow-wrap:anywhere] hover:border-muted-foreground/50 hover:shadow-md">
    <div className="flex items-start gap-3">
      <div className="min-w-0 flex-1">
        <p className="company-name m-0 text-[13px] leading-normal text-muted-foreground"><span className="font-semibold">{job.company}</span>{job.location && <> · {job.location}</>}</p>
        <h2 className="mb-0 mt-1.5 text-base font-bold leading-snug tracking-tight">
          <Link to={`/jobs/${job.id}`} className="job-title text-foreground after:absolute after:inset-0 after:z-[1] after:rounded-xl after:content-[''] hover:text-primary focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-ring">{job.title}</Link>
        </h2>
      </div>
      <SaveButton key={`${job.id}-${job.saved}`} id={job.id} saved={job.saved ?? false} onChange={onChange} />
    </div>
    <p className="job-meta mb-0 mt-2 flex flex-wrap gap-x-1.5 text-[13px] leading-normal text-muted-foreground empty:hidden">
      {job.experience_level && <span>{job.experience_level}</span>}
      {job.experience_level && job.employment_type && <span aria-hidden="true">·</span>}
      {job.employment_type && <span>{enumLabel(job.employment_type)}</span>}
    </p>
    {skills.length > 0 && <div className="mt-4"><Tags items={skills} /></div>}
    <div className="mt-auto pt-5 text-[13px]">
      {job.score !== undefined
        ? <span className="flex items-center gap-2"><Score value={job.score} /><span className="text-muted-foreground">{t('common.matchLabel')}</span></span>
        : <span className={salary ? 'font-semibold text-foreground' : 'text-muted-foreground'}>{salary ?? t('jobs.noSalary')}</span>}
      {(job.is_active === false || original || job.is_demo) && <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-xs leading-normal text-muted-foreground">
        {job.is_active === false && <span className="font-semibold text-destructive">{t('jobs.closed')}</span>}
        {original && <a className="relative z-[2] font-semibold text-primary underline underline-offset-2" href={original} target="_blank" rel="noopener noreferrer">{t('jobs.original')}</a>}
        {job.is_demo && <span>{t('common.demoJob')}</span>}
      </div>}
    </div>
  </article>;
}
export function Success({ message }: { message: string }) {
  const { message: translateMessage } = useI18n(); return <div className="success" role="status"><Check size={18} aria-hidden="true" className="shrink-0" />{translateMessage(message)}</div>; }
export const levelNames: Record<number, string> = { 1: 'common.levelBeginner', 2: 'common.levelIntermediate', 3: 'common.levelAdvanced' };
export function Field({ label, children }: { label: string; children: ReactNode }) {
  const id = useId();
  return <div className="field"><label htmlFor={id}>{label}</label>{isValidElement<{ id?: string }>(children) ? cloneElement(children, { id }) : children}</div>;
}
