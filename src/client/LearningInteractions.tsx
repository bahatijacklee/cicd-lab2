import { useState } from 'react';
import type { KnowledgeQuestion } from './content';

const completionKey = (slug: string) => `cicd-lab:lesson:${slug}:complete`;

export function LessonCompletion({ slug }: { slug: string }) {
  const [complete, setComplete] = useState(() => localStorage.getItem(completionKey(slug)) === 'true');
  const toggle = () => {
    const next = !complete;
    if (next) localStorage.setItem(completionKey(slug), 'true');
    else localStorage.removeItem(completionKey(slug));
    setComplete(next);
  };

  return (
    <section className="lesson-completion" aria-label="Lesson completion">
      <button type="button" className={`completion-button ${complete ? 'is-complete' : ''}`} aria-pressed={complete} onClick={toggle}>
        <span aria-hidden="true">{complete ? '✓' : '○'}</span>
        {complete ? 'Lesson completed' : 'Mark as completed'}
      </button>
      <p>Your completion is saved in this browser.</p>
    </section>
  );
}
export function KnowledgeCheck({ question }: { question: KnowledgeQuestion }) {
  const [selected, setSelected] = useState<number | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const correct = selected === question.answer;

  return (
    <section className="knowledge-check" aria-labelledby="knowledge-check-title">
      <div className="eyebrow">Knowledge check</div>
      <h2 id="knowledge-check-title">{question.prompt}</h2>
      <fieldset>
        <legend className="visually-hidden">Choose one answer</legend>
        {question.options.map((option, index) => (
          <label className={`quiz-option ${submitted && index === question.answer ? 'quiz-correct' : ''} ${submitted && selected === index && !correct ? 'quiz-incorrect' : ''}`} key={option}>
            <input type="radio" name="knowledge-check-answer" value={index} checked={selected === index} disabled={submitted} onChange={() => setSelected(index)} />
            <span>{option}</span>
            {submitted && index === question.answer && <span className="quiz-mark">Correct answer</span>}
            {submitted && selected === index && !correct && <span className="quiz-mark">Your selection</span>}
          </label>
        ))}
      </fieldset>
      {submitted ? (
        <div className={`quiz-feedback ${correct ? 'feedback-correct' : 'feedback-incorrect'}`} role="status">
          <strong>{correct ? 'Correct.' : 'Not quite.'}</strong> {question.explanation}
          <button type="button" className="text-link" onClick={() => { setSelected(null); setSubmitted(false); }}>Try again</button>
        </div>
      ) : (
        <button type="button" className="button primary" disabled={selected === null} onClick={() => setSubmitted(true)}>Check answer</button>
      )}
    </section>
  );
}
