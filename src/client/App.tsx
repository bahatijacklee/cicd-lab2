import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { Link, Route, Routes, useLocation, useNavigate, useParams } from 'react-router-dom';
import { docs, getDoc, navigation, type DocPage } from './content';
import { MarkdownContent, parseMarkdown, TableOfContents } from './MarkdownContent';
import { LearningPathPage, LearningPathsIndex } from './LearningPaths';
import { LabPage, LabsIndex } from './LabPages';
import { labs } from './labs';
import { learningPaths } from './learningPaths';
import { KnowledgeCheck, LessonCompletion } from './LearningInteractions';
import { Missing } from './SitePages';
import { ReadingTime } from './EducationalComponents';

const WorkflowPlayground = lazy(() =>
  import('./WorkflowPlayground').then((module) => ({ default: module.WorkflowPlayground })),
);

const playgroundLessons: Record<string, string> = {
  'your-first-workflow': 'basic-ci',
  'workflow-syntax': 'node-build',
  'events-and-triggers': 'basic-ci',
  'jobs-and-steps': 'multi-job',
  runners: 'basic-ci',
  'matrix-builds': 'matrix',
  'reusable-workflows': 'multi-job',
};

function Header({ onSearch, onMenu }: { onSearch: () => void; onMenu: () => void }) {
  const [dark, setDark] = useState(() => localStorage.getItem('theme') === 'dark');

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    localStorage.setItem('theme', dark ? 'dark' : 'light');
  }, [dark]);

  return (
    <header className="topbar">
      <button className="icon-button mobile-only" aria-label="Open navigation" onClick={onMenu}>☰</button>
      <Link className="brand" to="/"><span className="brand-mark">CI</span><span>CI/CD Lab</span></Link>
      <nav className="top-links" aria-label="Primary navigation">
        <Link to="/">Documentation</Link>
        <Link to="/learning-paths">Learning paths</Link>
        <Link to="/labs">Practical labs</Link>
        <Link to="/playground">Workflow Playground</Link>
        <a href={import.meta.env.VITE_GITHUB_URL ?? 'https://github.com/bahatijacklee/cicd-lab2'} target="_blank" rel="noreferrer">GitHub ↗</a>
      </nav>
      <div className="top-actions">
        <button className="search-trigger" onClick={onSearch} aria-label="Search documentation">⌕ <span>Search</span><kbd>⌘ K</kbd></button>
        <button className="icon-button" onClick={() => setDark((value) => !value)} aria-label={`Switch to ${dark ? 'light' : 'dark'} theme`}>{dark ? '☀' : '◐'}</button>
      </div>
    </header>
  );
}

function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const location = useLocation();
  const current = location.pathname.split('/').pop();
  const [expanded, setExpanded] = useState<Record<string, boolean>>(() => Object.fromEntries(navigation.map((section) => [section.title, true])));
  return (
    <>
      {open && <button className="drawer-backdrop" aria-label="Close navigation" onClick={onClose} />}
      <aside className={`sidebar ${open ? 'sidebar-open' : ''}`}>
        <div className="sidebar-heading">Learn CI/CD</div>
        <nav aria-label="Documentation navigation">
          <Link
            onClick={onClose}
            className={`sidebar-tool-link ${location.pathname === '/playground' ? 'active' : ''}`}
            aria-current={location.pathname === '/playground' ? 'page' : undefined}
            to="/playground"
          >
            Workflow Playground
          </Link>
          {navigation.map((section) => (
            <div className="nav-section" key={section.title}>
              <button className="section-toggle" aria-expanded={expanded[section.title]} onClick={() => setExpanded((value) => ({ ...value, [section.title]: !value[section.title] }))}>
                <span>{section.title}</span><span aria-hidden="true">{expanded[section.title] ? '−' : '+'}</span>
              </button>
              {expanded[section.title] && <div className="nav-items">{section.items.map((slug) => {
                const doc = getDoc(slug)!;
                const lab = labs.find((item) => item.slug === slug);
                const href = lab ? `/labs/${lab.slug}` : `/docs/${slug}`;
                const active = location.pathname === href;
                return <Link onClick={onClose} className={active ? 'active' : ''} aria-current={active ? 'page' : undefined} key={slug} to={href}>{doc.title}</Link>;
              })}</div>}
            </div>
          ))}
        </nav>
      </aside>
    </>
  );
}

function SearchDialog({ onClose }: { onClose: () => void }) {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const results = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return [];
    const makeExcerpt = (source: string, fallback: string) => {
      const text = source.replace(/[#*_`[\]>]/g, ' ').replace(/\s+/g, ' ').trim();
      const searchableQuery = normalized.replace(/[_-]+/g, ' ');
      const match = text.toLowerCase().indexOf(searchableQuery);
      if (match < 0) return fallback;
      const start = Math.max(0, match - 55);
      const end = Math.min(text.length, match + searchableQuery.length + 95);
      return `${start ? '…' : ''}${text.slice(start, end)}${end < text.length ? '…' : ''}`;
    };
    const docResults = docs
      .filter((doc) => `${doc.title} ${doc.description} ${doc.body}`.toLowerCase().includes(normalized))
      .map((doc) => ({ title: doc.title, description: makeExcerpt(`${doc.title} ${doc.description} ${doc.body}`, doc.description), href: `/docs/${doc.slug}` }));
    const pathResults = learningPaths
      .filter((path) => `${path.title} ${path.description} ${path.objectives.join(' ')} ${path.lessons.map((lesson) => lesson.title).join(' ')}`.toLowerCase().includes(normalized))
      .map((path) => ({ title: path.title, description: makeExcerpt(`${path.title} ${path.description} ${path.objectives.join(' ')} ${path.lessons.map((lesson) => lesson.title).join(' ')}`, path.description), href: `/learning-paths/${path.slug}` }));
    const labResults = labs
      .filter((lab) => `${lab.title} ${lab.intro} ${lab.objectives.join(' ')} ${lab.steps.map((step) => `${step.title} ${step.body}`).join(' ')}`.toLowerCase().includes(normalized))
      .map((lab) => ({ title: lab.title, description: makeExcerpt(`${lab.title} ${lab.intro} ${lab.objectives.join(' ')} ${lab.steps.map((step) => `${step.title} ${step.body}`).join(' ')}`, lab.intro), href: `/labs/${lab.slug}` }));
    const toolResults = 'workflow playground pipeline simulator yaml editor'.includes(normalized)
      ? [{ title: 'Workflow Playground', description: 'Edit GitHub Actions YAML, validate its structure, and safely simulate a workflow.', href: '/playground' }]
      : [];
    return [...docResults, ...pathResults, ...labResults, ...toolResults];
  }, [query]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
      if (event.key === 'ArrowDown') { event.preventDefault(); setActiveIndex((index) => Math.min(index + 1, results.length - 1)); }
      if (event.key === 'ArrowUp') { event.preventDefault(); setActiveIndex((index) => Math.max(index - 1, 0)); }
      if (event.key === 'Enter' && results[activeIndex]) { navigate(results[activeIndex].href); onClose(); }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [activeIndex, navigate, onClose, results]);

  return (
    <div className="search-overlay" role="dialog" aria-modal="true" aria-label="Search documentation">
      <button className="search-dismiss" onClick={onClose} aria-label="Close search" />
      <div className="search-panel">
        <div className="search-input-wrap"><span aria-hidden="true">⌕</span><input autoFocus value={query} onChange={(event) => { setQuery(event.target.value); setActiveIndex(0); }} placeholder="Search docs..." aria-label="Search docs" /></div>
        {query && !results.length && <p className="empty-state">No documentation found for “{query}”. Try a different term.</p>}
        {!query && <p className="empty-state">Search page titles, headings, and examples.</p>}
        <div className="search-results">{results.map((result, index) => <button className={index === activeIndex ? 'search-result-active' : ''} key={`${result.href}-${result.title}`} onMouseEnter={() => setActiveIndex(index)} onClick={() => { navigate(result.href); onClose(); }}><strong>{result.title}</strong><span>{result.description}</span></button>)}</div>
      </div>
    </div>
  );
}

function DocPageView({ doc }: { doc: DocPage }) {
  const parsed = useMemo(() => parseMarkdown(doc.body), [doc.body]);
  const index = docs.findIndex((item) => item.slug === doc.slug);
  const previous = docs[index - 1];
  const next = docs[index + 1];
  return (
    <main className="content-layout">
      <article className="doc-content">
        <nav className="breadcrumbs" aria-label="Breadcrumb"><Link to="/">Docs</Link><span>/</span><span>{doc.section}</span><span>/</span><span>{doc.title}</span></nav>
        <div className="eyebrow">{doc.section} · {doc.level} · <ReadingTime text={doc.body} /></div>
        <h1>{doc.title}</h1>
        <p className="lead">{doc.description}</p>
        <div className="rule" />
        <MarkdownContent html={parsed.html} />
        {playgroundLessons[doc.slug] && (
          <aside className="playground-callout">
            <div>
              <strong>Try this workflow in the playground</strong>
              <p>Explore the {doc.title.toLowerCase()} example, edit its YAML, and inspect its structure.</p>
            </div>
            <Link className="button secondary" to={`/playground?template=${playgroundLessons[doc.slug]}`}>Open example →</Link>
          </aside>
        )}
        {doc.question && <KnowledgeCheck question={doc.question} />}
        <LessonCompletion slug={doc.slug} />
        <div className="page-nav"><span>{previous && <Link to={`/docs/${previous.slug}`} className="page-nav-card"><span>← Previous</span><strong>{previous.title}</strong></Link>}</span><span>{next && <Link to={`/docs/${next.slug}`} className="page-nav-card next"><span>Next →</span><strong>{next.title}</strong></Link>}</span></div>
      </article>
      <TableOfContents headings={parsed.headings} />
    </main>
  );
}

function Home() {
  return <main className="home content-layout"><article className="doc-content home-content"><div className="eyebrow">A practical learning path</div><h1>Ship with confidence.</h1><p className="lead">Learn how continuous integration, delivery, and deployment turn small changes into reliable software releases.</p><div className="home-actions"><Link className="button primary" to="/docs/introduction">Get started →</Link><Link className="button secondary" to="/docs/your-first-workflow">Your first workflow</Link></div><div className="rule" /><h2>Guided learning</h2><div className="topic-grid">{[['Beginner', 'CI/CD Foundations', 'foundations'], ['Intermediate', 'Building Automated Pipelines', 'automated-pipelines'], ['Advanced', 'Production-Ready CI/CD', 'production-cicd']].map(([level, text, slug]) => <Link className="topic-card" to={`/learning-paths/${slug}`} key={level}><span>{level}</span><strong>{text}</strong><em>View learning path →</em></Link>)}</div><div className="featured"><div><span className="eyebrow">Featured tutorial</span><h2>Your first Node.js testing workflow</h2><p>Use one repeatable command to verify TypeScript, tests, and a production build on every pull request.</p><Link to="/docs/your-first-workflow">Read the tutorial →</Link></div><pre><code>{`name: Verify
on: [push, pull_request]
jobs:
  verify:
    runs-on: ubuntu-latest
    steps:
      - run: npm ci
      - run: npm run verify`}</code></pre></div><div className="lab-callout"><div><span className="eyebrow">Hands-on labs</span><h2>Turn concepts into muscle memory.</h2></div><Link className="button secondary" to="/labs">Browse labs →</Link></div></article></main>;
}

function DocRoute() {
  const { slug } = useParams();
  const doc = slug ? getDoc(slug) : undefined;
  return doc ? <DocPageView doc={doc} /> : <Missing />;
}

export default function App() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); setSearchOpen(true); } };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);
  return <><Header onSearch={() => setSearchOpen(true)} onMenu={() => setSidebarOpen(true)} /><div className="site-shell"><Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} /><Routes><Route path="/" element={<Home />} /><Route path="/docs/:slug" element={<DocRoute />} /><Route path="/learning-paths" element={<LearningPathsIndex />} /><Route path="/learning-paths/:slug" element={<LearningPathPage />} /><Route path="/labs" element={<LabsIndex />} /><Route path="/labs/:slug" element={<LabPage />} /><Route path="/playground" element={<Suspense fallback={<main className="content-layout" aria-busy="true">Loading Workflow Playground…</main>}><WorkflowPlayground /></Suspense>} /><Route path="*" element={<Missing />} /></Routes></div>{searchOpen && <SearchDialog onClose={() => setSearchOpen(false)} />}</>;
}
