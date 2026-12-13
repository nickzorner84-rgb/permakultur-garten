import { useEffect } from 'react';
import { GLOSSARY, getEntry, glossaryHref } from '../glossary/data';
import { useRouteParam } from '../routes';

export function GlossaryPage() {
  const selected = useRouteParam();

  useEffect(() => {
    if (!selected) return;
    const el = document.getElementById(`g-${selected}`);
    el?.scrollIntoView?.({ block: 'start' });
    el?.focus({ preventScroll: true });
  }, [selected]);

  return (
    <section className="stack">
      <div>
        <h1>Glossar</h1>
        <p className="muted">{GLOSSARY.length} Fachbegriffe rund um Garten, Boden und Permakultur.</p>
      </div>
      <dl className="glossary">
        {GLOSSARY.map((e) => (
          <div key={e.id} id={`g-${e.id}`} tabIndex={-1} className={`card glossary-entry${e.id === selected ? ' is-selected' : ''}`}>
            <dt>
              <h2>{e.term}</h2>
            </dt>
            <dd>
              <p>{e.short}</p>
              {e.details && <p>{e.details}</p>}
              {e.related && e.related.length > 0 && (
                <p className="related">
                  Siehe auch:{' '}
                  {e.related.map((r, i) => {
                    const target = getEntry(r);
                    return target ? (
                      <span key={r}>
                        {i > 0 && ', '}
                        <a href={glossaryHref(r)}>{target.term}</a>
                      </span>
                    ) : null;
                  })}
                </p>
              )}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
