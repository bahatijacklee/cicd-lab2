import type { ReactNode } from 'react';
import { slugifyHeading } from './MarkdownContent';

export function Callout({ kind, title, children }: { kind: 'tip' | 'warning' | 'success' | 'note'; title: string; children: ReactNode }) {
  return <aside className={`callout callout-${kind}`} role="note"><strong>{title}</strong><div className="callout-body">{children}</div></aside>;
}

export function DifficultyLabel({ level }: { level: string }) {
  return <span className="difficulty-label">{level}</span>;
}

export function LearningObjectives({ items, id = 'learning-objectives' }: { items: string[]; id?: string }) {
  return <section><h2 id={id}>Learning objectives</h2><ul>{items.map((item) => <li key={item}>{item}</li>)}</ul></section>;
}

export function Prerequisites({ items, id = 'prerequisites' }: { items: string[]; id?: string }) {
  return <section><h2 id={id}>Prerequisites</h2><ul>{items.map((item) => <li key={item}>{item}</li>)}</ul></section>;
}

export function ReadingTime({ text }: { text: string }) {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  const minutes = Math.max(1, Math.ceil(words / 200));
  return <span>{minutes} min read</span>;
}

export function StepList({ steps }: { steps: { title: string; content: ReactNode }[] }) {
  return <ol className="lab-step-list">{steps.map((step, index) => <li key={`${index}-${step.title}`}><span className="step-count">{index + 1}</span><div><h3 id={slugifyHeading(step.title)}>{step.title}</h3>{step.content}</div></li>)}</ol>;
}

export function VerificationChecklist({ items }: { items: string[] }) {
  return <ul className="verification-list">{items.map((item) => <li key={item}><span aria-hidden="true">□</span>{item}</li>)}</ul>;
}

export function CollapsibleSolution({ title = 'Reveal the reference solution', id, children }: { title?: string; id?: string; children: ReactNode }) {
  return <details id={id} className="solution-details"><summary>{title}</summary>{children}</details>;
}
