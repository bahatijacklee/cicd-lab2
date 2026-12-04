import { Link, useParams } from 'react-router-dom';
import { labs, getLab } from './labs';
import { MarkdownContent, parseMarkdown, TableOfContents, type Heading, slugifyHeading } from './MarkdownContent';
import { Missing } from './SitePages';
import { Callout, CollapsibleSolution, DifficultyLabel, LearningObjectives, Prerequisites, StepList, VerificationChecklist } from './EducationalComponents';

const labPlaygroundActivities: Record<string, { template: string; tasks: string[] }> = {
  'create-first-workflow': {
    template: 'basic-ci',
    tasks: ['Adjust the push or pull-request trigger.', 'Add or rename a test step, then inspect validation and the generated graph.'],
  },
  'automate-tests': {
    template: 'basic-ci',
    tasks: ['Confirm the pull-request trigger and test job.', 'Choose the test step as the simulated failure and inspect the resulting status and logs.'],
  },
  'build-node-app': {
    template: 'node-build',
    tasks: ['Inspect the type-check, test, and build steps.', 'Add a separate job and compare its independent execution with a job connected by needs.'],
  },
  'deploy-application': {
    template: 'deployment',
    tasks: ['Inspect the deployment environment and placeholder secret reference.', 'Follow the needs edge from build to deploy and review the permission scope.'],
  },
  'troubleshoot-failed-runs': {
    template: 'basic-ci',
    tasks: ['Remove runs-on from the test job to create a configuration error.', 'Restore the runner and validate the workflow again.'],
  },
};

export function LabsIndex() {
  return (
    <main className="content-layout">
      <article className="doc-content">
        <nav className="breadcrumbs" aria-label="Breadcrumb"><Link to="/">Docs</Link><span>/</span><span>Practical Labs</span></nav>
        <div className="eyebrow">Practice in a repository</div>
        <h1>Hands-on Labs</h1>
        <p className="lead">Work through realistic tasks, verify each result, and reveal reference solutions only after you have tried the exercise.</p>
        <div className="rule" />
        <div className="path-list">{labs.map((lab) => <section className="path-card" key={lab.slug}>
          <span className="difficulty-label">{lab.difficulty} · {lab.duration}</span>
          <h2><Link to={`/labs/${lab.slug}`}>{lab.title}</Link></h2>
          <p>{lab.intro}</p>
          <Link className="text-link" to={`/labs/${lab.slug}`}>Open lab →</Link>
        </section>)}</div>
      </article>
    </main>
  );
}

export function LabPage() {
  const { slug = '' } = useParams();
  const lab = getLab(slug);
  if (!lab) return <Missing />;
  const index = labs.findIndex((item) => item.slug === lab.slug);
  const previous = labs[index - 1];
  const next = labs[index + 1];
  const solution = parseMarkdown(`\`\`\`yaml\n${lab.solution}\n\`\`\``);
  const renderedSteps = lab.steps.map((step) => ({
    title: step.title,
    content: <MarkdownContent html={parseMarkdown(step.body).html} />,
  }));
  const playgroundActivity = labPlaygroundActivities[lab.slug];
  const headings: Heading[] = [
    { id: 'lab-scenario', text: 'Scenario', level: 2 },
    { id: 'learning-objectives', text: 'Learning objectives', level: 2 },
    { id: 'prerequisites', text: 'Prerequisites', level: 2 },
    { id: 'step-by-step-instructions', text: 'Step-by-step instructions', level: 2 },
    ...lab.steps.map((step) => ({ id: slugifyHeading(step.title), text: step.title, level: 3 })),
    { id: 'interactive-playground-exercise', text: 'Interactive playground exercise', level: 2 },
    { id: 'expected-results', text: 'Expected results', level: 2 },
    { id: 'verification-checklist', text: 'Verification checklist', level: 2 },
    { id: 'common-mistakes', text: 'Common mistakes', level: 2 },
    { id: 'troubleshooting', text: 'Troubleshooting', level: 2 },
    { id: 'optional-challenge', text: 'Optional challenge', level: 2 },
    { id: 'lab-solution', text: 'Reference solution', level: 2 },
  ];

  return (
    <main className="content-layout">
      <article className="doc-content lab-content">
        <nav className="breadcrumbs" aria-label="Breadcrumb"><Link to="/">Docs</Link><span>/</span><Link to="/labs">Practical Labs</Link><span>/</span><span>{lab.title}</span></nav>
        <div className="eyebrow">Hands-on lab · <DifficultyLabel level={lab.difficulty} /> · {lab.duration}</div>
        <h1>{lab.title}</h1>
        <p className="lead">{lab.intro}</p>
        <div className="rule" />
        <h2 id="lab-scenario">Scenario</h2><Callout kind="note" title={lab.title}>{lab.scenario}</Callout>
        <LearningObjectives items={lab.objectives} />
        <Prerequisites items={lab.prerequisites} />
        <section className="lab-steps"><h2 id="step-by-step-instructions">Step-by-step instructions</h2><StepList steps={renderedSteps} /></section>
        {playgroundActivity && (
          <section className="playground-activity" aria-labelledby="interactive-playground-exercise">
            <h2 id="interactive-playground-exercise">Interactive playground exercise</h2>
            <p>These optional activities complement the repository lab. They do not execute commands or change a GitHub repository.</p>
            <ol>{playgroundActivity.tasks.map((task) => <li key={task}>{task}</li>)}</ol>
            <Link className="button secondary" to={`/playground?template=${playgroundActivity.template}`}>Open {playgroundActivity.template} in Workflow Playground →</Link>
          </section>
        )}
        <h2 id="expected-results">Expected results</h2><Callout kind="success" title="Success criteria">{lab.expected}</Callout>
        <section><h2 id="verification-checklist">Verification checklist</h2><VerificationChecklist items={lab.checklist} /></section>
        <section><h2 id="common-mistakes">Common mistakes</h2><ul>{lab.mistakes.map((item) => <li key={item}>{item}</li>)}</ul></section>
        <section><h2 id="troubleshooting">Troubleshooting</h2><ul>{lab.troubleshooting.map((item) => <li key={item}>{item}</li>)}</ul></section>
        <h2 id="optional-challenge">Optional challenge</h2><Callout kind="tip" title="Try this next">{lab.challenge}</Callout>
        <CollapsibleSolution id="lab-solution">
          <p>Try the exercise before opening the solution. Adapt this example to your repository and review permissions before using it.</p>
          <MarkdownContent html={solution.html} />
        </CollapsibleSolution>
        <nav className="page-nav" aria-label="Lab navigation">
          <span>{previous && <Link to={`/labs/${previous.slug}`} className="page-nav-card"><span>← Previous lab</span><strong>{previous.title}</strong></Link>}</span>
          <span>{next && <Link to={`/labs/${next.slug}`} className="page-nav-card next"><span>Next lab →</span><strong>{next.title}</strong></Link>}</span>
        </nav>
      </article>
      <TableOfContents headings={headings} />
    </main>
  );
}

export { labs };
