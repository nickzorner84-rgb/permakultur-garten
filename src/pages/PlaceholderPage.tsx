import type { ReactNode } from 'react';

export function PlaceholderPage({ title, text }: { title: string; text: ReactNode }) {
  return (
    <section className="card">
      <h1>{title}</h1>
      <p className="muted">{text}</p>
      <p className="badge">Kommt in einem der nächsten Sprints</p>
    </section>
  );
}
