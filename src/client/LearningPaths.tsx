import { Link, useParams } from 'react-router-dom';
import { learningPaths, getLearningPath } from './learningPaths';
import { getDoc } from './content';
import { Missing } from './SitePages';
import { DifficultyLabel, LearningObjectives, Prerequisites } from './EducationalComponents';
import { TableOfContents, type Heading } from './MarkdownContent';

export function LearningPathsIndex() {
  return (
    <main className="content-layout">
      <article className="doc-content">
        <div className="breadcrumbs"><Link to="/">Docs</Link><span>/</span><span>Learning Paths</span></div>
        <div className="eyebrow">Guided curriculum</div>
        <h1>Learning Paths</h1>
        <p className="lead">Follow an ordered route through the documentation. Each path builds from practical lessons toward an outcome you can apply in a repository.</p>
        <div className="rule" />
        <div className="path-list">
          {learningPaths.map((path) => (
            <section className="path-card" key={path.slug}>
              <DifficultyLabel level={path.difficulty} />
              <h2>{path.title}</h2>
              <p>{path.description}</p>
              <div className="path-meta">{path.lessons.length} lessons <span aria-hidden="true">·</span> {path.estimatedTime}</div>
              <Link className="text-link" to={`/learning-paths/${path.slug}`}>View learning path →</Link>
            </section>
          ))}
        </div>
      </article>
    </main>
  );
}

export function LearningPathPage() {
  const { slug = '' } = useParams();
  const path = getLearningPath(slug);
  if (!path) return <Missing />;
  const headings: Heading[] = [
    { id: 'learning-objectives', text: 'Learning objectives', level: 2 },
    { id: 'prerequisites', text: 'Prerequisites', level: 2 },
    { id: 'learning-lessons', text: 'Lessons', level: 2 },
    { id: 'learning-outcome', text: 'Expected outcome', level: 2 },
  ];

  return (
    <main className="content-layout">
      <article className="doc-content">
        <nav className="breadcrumbs" aria-label="Breadcrumb"><Link to="/">Docs</Link><span>/</span><Link to="/learning-paths">Learning Paths</Link><span>/</span><span>{path.title}</span></nav>
        <div className="eyebrow">Guided learning · {path.estimatedTime} · <DifficultyLabel level={path.difficulty} /></div>
        <h1>{path.title}</h1>
        <p className="lead">{path.description}</p>
        <div className="rule" />
        <LearningObjectives items={path.objectives} />
        <Prerequisites items={path.prerequisites} />
        <section className="lesson-list-section">
          <h2 id="learning-lessons">Lessons</h2>
          <ol className="lesson-list">{path.lessons.map((lesson, index) => {
            const doc = getDoc(lesson.docSlug);
            return <li key={`${lesson.docSlug}-${index}`}><span className="lesson-number">{String(index + 1).padStart(2, '0')}</span><div><Link to={`/docs/${lesson.docSlug}`}>{lesson.title}</Link><p>{doc?.description}</p></div></li>;
          })}</ol>
        </section>
        <aside className="learning-outcome" id="learning-outcome"><strong>Expected outcome</strong><p>{path.outcome}</p></aside>
        <Link className="button primary" to={`/docs/${path.lessons[0].docSlug}`}>Start learning →</Link>
      </article>
      <TableOfContents headings={headings} />
    </main>
  );
}

export { learningPaths };
