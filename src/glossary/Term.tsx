import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { getEntry, glossaryHref } from './data';

interface Props {
  /** ID des Glossar-Eintrags */
  id: string;
  /** angezeigter Text; Standard ist der Begriff selbst */
  children?: ReactNode;
}

/**
 * Antippbarer Fachbegriff (US-3.1): öffnet ein kleines Fenster mit der
 * Kurz-Erklärung, ohne die Seite zu verlassen, und verlinkt den vollen Eintrag.
 */
export function Term({ id, children }: Props) {
  const entry = getEntry(id);
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLSpanElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const popRef = useRef<HTMLSpanElement>(null);
  const popId = useId();

  // Fenster nach links schieben, wenn es sonst rechts aus dem Bildschirm ragt
  useLayoutEffect(() => {
    const pop = popRef.current;
    if (!open || !pop) return;
    pop.style.removeProperty('left');
    if (getComputedStyle(pop).position !== 'absolute') return;
    const overflow = pop.getBoundingClientRect().right - (document.documentElement.clientWidth - 12);
    if (overflow > 0) pop.style.left = `${-overflow}px`;
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        btnRef.current?.focus();
      }
    };
    const onPointer = (e: PointerEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPointer);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPointer);
    };
  }, [open]);

  if (!entry) return <>{children ?? id}</>;

  return (
    <span className="term-wrap" ref={wrapRef}>
      <button
        ref={btnRef}
        type="button"
        className="term"
        aria-expanded={open}
        aria-controls={open ? popId : undefined}
        onClick={() => setOpen((o) => !o)}
      >
        {children ?? entry.term}
      </button>
      {open && (
        <span ref={popRef} id={popId} role="dialog" aria-label={entry.term} className="term-pop">
          <span className="term-pop-head">
            <strong>{entry.term}</strong>
            <button type="button" className="term-close" aria-label="Schließen" onClick={() => setOpen(false)}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </span>
          <span className="term-pop-text">{entry.short}</span>
          <a href={glossaryHref(entry.id)} onClick={() => setOpen(false)}>
            Mehr im Glossar
          </a>
        </span>
      )}
    </span>
  );
}
