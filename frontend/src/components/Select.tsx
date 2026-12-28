import { Children, isValidElement, useEffect, useId, useLayoutEffect, useRef, useState,
  type ChangeEvent, type CSSProperties, type FocusEvent, type KeyboardEvent, type ReactNode } from 'react';
import { Check, ChevronDown, Search } from 'lucide-react';
import { useI18n } from '../i18n';
import { cn } from '../lib/cn';

type Option = { value: string; label: string; disabled: boolean; lang?: string };
type OptionProps = { value?: string | number; children?: ReactNode; disabled?: boolean; lang?: string };
type Props = {
  /** Plain <option> elements, as in a native select. */
  children: ReactNode;
  id?: string;
  name?: string;
  value?: string | number;
  defaultValue?: string | number;
  required?: boolean;
  disabled?: boolean;
  onChange?: (event: ChangeEvent<HTMLSelectElement>) => void;
  className?: string;
  triggerClassName?: string;
  'aria-label'?: string;
};

const SEARCH_FROM = 9; // Longer lists get a search field.
const GAP = 6;

function text(node: ReactNode): string {
  return Children.toArray(node).map(child => typeof child === 'string' || typeof child === 'number' ? String(child)
    : isValidElement<OptionProps>(child) ? text(child.props.children) : '').join('');
}
function readOptions(children: ReactNode): Option[] {
  return Children.toArray(children).flatMap(child => {
    if (!isValidElement<OptionProps>(child)) return [];
    const { value, children: content, disabled, lang } = child.props;
    if (child.type !== 'option') return readOptions(content);
    const label = text(content);
    return [{ value: String(value ?? label), label, disabled: !!disabled, lang }];
  });
}

/**
 * Themed select with combobox semantics. A hidden native select keeps the value, so FormData, `required`
 * and change handlers work as usual. The list is a popover: it opens above modal dialogs and is never clipped.
 */
export default function Select({ children, id, name, value, defaultValue, required, disabled, onChange, className, triggerClassName, 'aria-label': label }: Props) {
  const { t } = useI18n();
  const options = readOptions(children);
  const [inner, setInner] = useState(String(defaultValue ?? ''));
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(-1);
  const [invalid, setInvalid] = useState(false);
  const [place, setPlace] = useState<CSSProperties>({});
  const native = useRef<HTMLSelectElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const popup = useRef<HTMLDivElement>(null);
  const typed = useRef({ text: '', at: 0 });
  const uid = useId();
  const listId = `${uid}list`, errorId = `${uid}error`;
  const optionId = (index: number) => `${uid}option${index}`;

  // Options can arrive after the first render, so the selection is resolved on every render.
  const find = (wanted: string | number | undefined) => options.find(option => option.value === String(wanted ?? ''));
  const selected = find(value ?? inner) ?? find(defaultValue) ?? options.find(option => !option.disabled) ?? options[0];
  const searchable = options.length >= SEARCH_FROM;
  const needle = query.trim().toLocaleLowerCase();
  const visible = open && needle ? options.filter(option => option.label.toLocaleLowerCase().includes(needle)) : options;
  const activeId = open && visible[active] ? optionId(active) : undefined;

  function show(index = options.findIndex(option => option === selected), search = '') {
    if (disabled) return;
    trigger.current?.focus(); // Safari does not focus a clicked button.
    setQuery(search); setActive(index); setOpen(true);
  }
  function hide() { trigger.current?.focus(); setOpen(false); }
  function choose(option: Option | undefined) {
    if (!option || option.disabled) return;
    hide();
    const element = native.current;
    if (!element || element.value === option.value) return;
    element.value = option.value;
    element.dispatchEvent(new Event('change', { bubbles: true }));
  }
  function change(event: ChangeEvent<HTMLSelectElement>) {
    setInvalid(false); setInner(event.target.value); onChange?.(event);
  }

  function move(from: number, step: 1 | -1) {
    for (let index = from; index >= 0 && index < visible.length; index += step) if (!visible[index].disabled) { setActive(index); return; }
  }
  function typeAhead(key: string) {
    const now = Date.now(), previous = typed.current;
    const buffer = (now - previous.at < 700 ? previous.text : '') + key.toLocaleLowerCase();
    typed.current = { text: buffer, at: now };
    const prefix = new Set(buffer).size === 1 ? buffer[0] : buffer; // Repeating a letter cycles through its options.
    const current = open ? active : options.findIndex(option => option === selected);
    const start = current + (prefix.length === 1 ? 1 : 0);
    const match = options.map((_, offset) => (start + offset + options.length) % options.length)
      .find(index => !options[index].disabled && options[index].label.toLocaleLowerCase().startsWith(prefix));
    if (!open) show(match); else if (match !== undefined) setActive(match);
  }
  function keyDown(event: KeyboardEvent) {
    if (event.nativeEvent.isComposing || event.ctrlKey || event.metaKey) return;
    const { key } = event;
    const inSearch = event.target instanceof HTMLInputElement;
    const printable = key.length === 1 && key !== ' ';
    if (!open) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(key)) { event.preventDefault(); show(); }
      else if (printable) { event.preventDefault(); if (searchable) show(0, key); else typeAhead(key); }
      return;
    }
    if (key === 'Escape') { event.preventDefault(); event.stopPropagation(); hide(); } // Keep a surrounding dialog open.
    else if (key === 'Tab') hide();
    else if (key === 'ArrowDown') { event.preventDefault(); move(active + 1, 1); }
    else if (key === 'ArrowUp') { event.preventDefault(); move(active - 1, -1); }
    else if (key === 'Home' && !inSearch) { event.preventDefault(); move(0, 1); }
    else if (key === 'End' && !inSearch) { event.preventDefault(); move(visible.length - 1, -1); }
    else if (key === 'Enter' || (key === ' ' && !inSearch)) { event.preventDefault(); choose(visible[active]); }
    else if (printable && !inSearch) { event.preventDefault(); typeAhead(key); }
  }
  function blur(event: FocusEvent) {
    if (open && !event.currentTarget.contains(event.relatedTarget)) setOpen(false);
  }

  useLayoutEffect(() => {
    if (!open) return;
    function position(event?: Event) {
      if (event && event.target instanceof Node && popup.current?.contains(event.target)) return;
      const rect = trigger.current?.getBoundingClientRect(); if (!rect) return;
      const { clientWidth, clientHeight } = document.documentElement;
      const below = clientHeight - rect.bottom - GAP * 2, above = rect.top - GAP * 2;
      const up = below < 220 && above > below;
      const width = Math.min(Math.max(rect.width, 200), clientWidth - 16);
      setPlace({
        width, left: Math.max(8, Math.min(rect.left, clientWidth - width - 8)), maxHeight: Math.max(120, Math.min(320, up ? above : below)),
        ...(up ? { top: 'auto', bottom: clientHeight - rect.top + GAP } : { top: rect.bottom + GAP, bottom: 'auto' }),
      });
    }
    popup.current?.showPopover();
    position();
    popup.current?.querySelector('input')?.focus();
    window.addEventListener('resize', position);
    window.addEventListener('scroll', position, true);
    return () => { window.removeEventListener('resize', position); window.removeEventListener('scroll', position, true); };
  }, [open]);
  useEffect(() => {
    if (activeId) document.getElementById(activeId)?.scrollIntoView({ block: 'nearest' });
  }, [activeId]);

  return <div className={cn('relative min-w-0', className)} onBlur={blur} onKeyDown={keyDown}>
    <button ref={trigger} id={id} type="button" role="combobox" disabled={disabled} onClick={() => open ? hide() : show()}
      aria-label={label} aria-haspopup="listbox" aria-expanded={open} aria-controls={open ? listId : undefined}
      aria-activedescendant={searchable ? undefined : activeId} aria-required={required || undefined}
      aria-invalid={invalid || undefined} aria-describedby={invalid ? errorId : undefined}
      className={cn('flex min-h-[41px] w-full cursor-pointer items-center gap-2 rounded-[7px] border border-input bg-card px-3 py-2 text-left text-xs text-foreground transition-colors hover:border-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring disabled:cursor-not-allowed disabled:border-input disabled:bg-muted disabled:text-muted-foreground',
        invalid && 'border-destructive', triggerClassName)}>
      <span lang={selected?.lang} className={cn('min-w-0 flex-1 truncate', selected?.value === '' && selected.disabled && 'text-muted-foreground')}>{selected?.label}</span>
      <ChevronDown size={16} aria-hidden="true" className={cn('shrink-0 text-muted-foreground transition-transform', open && 'rotate-180')} />
    </button>
    <select ref={native} name={name} required={required} disabled={disabled} value={selected?.value ?? ''} onChange={change} tabIndex={-1} aria-hidden="true"
      onInvalid={event => {
        // The browser would anchor its message to the hidden control, so show it under the trigger instead.
        event.preventDefault(); setInvalid(true);
        if (event.currentTarget.form?.querySelector(':invalid') === event.currentTarget) setTimeout(() => trigger.current?.focus());
      }}
      className="pointer-events-none absolute inset-0 size-full appearance-none border-0 p-0 opacity-0">
      {children}
    </select>
    {invalid && <span id={errorId} role="alert" className="mt-1 block text-xs text-destructive">{t('validation.required')}</span>}
    {open && <div ref={popup} popover="manual" style={place} onMouseDown={event => { if (!(event.target instanceof HTMLInputElement)) event.preventDefault(); }}
      className="fixed right-auto m-0 flex flex-col overflow-hidden rounded-lg border border-border bg-popover p-1 text-left text-[13px] font-normal text-popover-foreground shadow-lg">
      {searchable && <div className="mb-1 flex shrink-0 items-center gap-2 border-0 border-b border-solid border-border px-2.5">
        <Search size={15} aria-hidden="true" className="shrink-0 text-muted-foreground" />
        <input value={query} onChange={event => { setQuery(event.target.value); setActive(0); }} role="combobox" autoComplete="off"
          aria-label={t('common.search')} placeholder={t('common.search')} aria-expanded="true" aria-autocomplete="list" aria-controls={listId} aria-activedescendant={activeId}
          className="min-h-10 min-w-0 flex-1 border-0 bg-transparent p-0 text-[13px] text-foreground shadow-none outline-none placeholder:text-muted-foreground" />
      </div>}
      <div id={listId} role="listbox" aria-label={label ?? t('common.options')} tabIndex={-1} className="min-h-0 overflow-y-auto">
        {visible.map((option, index) => <div key={option.value} id={optionId(index)} role="option" lang={option.lang}
          aria-selected={option === selected} aria-disabled={option.disabled || undefined}
          onPointerMove={() => { if (index !== active && !option.disabled) setActive(index); }} onClick={() => choose(option)}
          className={cn('flex min-h-10 cursor-pointer select-none items-center gap-2 rounded-md px-2.5 py-2', index === active && 'bg-muted',
            option === selected && 'font-semibold', option.disabled && 'cursor-default text-muted-foreground')}>
          <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{option.label}</span>
          {option === selected && <Check size={15} aria-hidden="true" className="shrink-0 text-primary" />}
        </div>)}
      </div>
      {!visible.length && <p role="status" className="m-0 px-2.5 py-3 text-center text-muted-foreground">{t('common.noResults')}</p>}
    </div>}
  </div>;
}
