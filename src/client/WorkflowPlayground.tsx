import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  analyzeWorkflow,
} from './workflow/workflowValidation';
import {
  createSimulation,
  advanceSimulation,
} from './workflow/workflowSimulation';
import { explainWorkflowKey } from './workflow/workflowExplanations';
import {
  getJobLevels,
} from './workflow/workflowGraph';
import { getWorkflowTemplate, workflowTemplates } from './workflow/templates';
import type {
  NormalizedWorkflow,
  SimulationState,
  SimulationStatus,
  ValidationIssue,
  WorkflowJob,
  WorkflowStep,
} from './workflow/types';

const draftKey = 'cicd-lab:workflow-playground:draft';
const templateKey = 'cicd-lab:workflow-playground:template';
const WorkflowEditor = lazy(() => import('./WorkflowEditor'));
const learningKeys = [
  'name', 'on', 'push', 'pull_request', 'workflow_dispatch', 'jobs', 'runs-on', 'steps',
  'uses', 'run', 'with', 'env', 'secrets', 'permissions', 'needs', 'strategy', 'matrix', 'if',
];

function initialTemplateId(search: string): string {
  const requested = new URLSearchParams(search).get('template');
  if (getWorkflowTemplate(requested)) return requested!;
  const saved = localStorage.getItem(templateKey);
  return getWorkflowTemplate(saved) ? saved! : workflowTemplates[0].id;
}
function TemplateSelector({
  selectedId,
  dirty,
  onSelect,
}: {
  selectedId: string;
  dirty: boolean;
  onSelect: (id: string) => void;
}) {
  const selected = getWorkflowTemplate(selectedId) ?? workflowTemplates[0];
  return (
    <section className="playground-templates" aria-labelledby="template-heading">
      <div>
        <h2 id="template-heading">Start from a template</h2>
        <p>Choose an example, then edit it freely. {dirty && <strong>Unsaved edits will be replaced only after confirmation.</strong>}</p>
      </div>
      <label className="template-picker">
        <span>Workflow template</span>
        <select value={selected.id} onChange={(event) => onSelect(event.target.value)}>
          {workflowTemplates.map((template) => (
            <option value={template.id} key={template.id}>{template.name} · {template.difficulty}</option>
          ))}
        </select>
      </label>
      <div className="template-summary" aria-live="polite">
        <strong>{selected.description}</strong>
        <span><b>Learning outcome:</b> {selected.outcome}</span>
      </div>
    </section>
  );
}

function WorkflowValidator({ issues }: { issues: ValidationIssue[] }) {
  const errors = issues.filter((item) => item.severity === 'error');
  const warnings = issues.filter((item) => item.severity === 'warning');
  const info = issues.filter((item) => item.severity === 'info');
  const syntaxErrors = errors.filter((item) => item.category === 'syntax').length;
  const configurationErrors = errors.filter((item) => item.category === 'configuration').length;
  return (
    <section className="playground-panel validation-panel" aria-labelledby="validation-heading">
      <div className="panel-heading">
        <div><span className="eyebrow">Feedback</span><h2 id="validation-heading">Validation</h2></div>
        <span className={`validation-state ${errors.length ? 'has-errors' : 'is-valid'}`}>
          {syntaxErrors ? 'YAML syntax invalid' : 'YAML syntax valid'}
          {configurationErrors ? ` · ${configurationErrors} workflow error${configurationErrors === 1 ? '' : 's'}` : ''}
        </span>
      </div>
      <p className="validation-scope">YAML syntax and common workflow structure are checked locally. This is not a complete GitHub Actions schema validator.</p>
      {!issues.length && <p className="validation-empty" role="status">YAML syntax is valid and basic workflow checks passed. Verify the workflow with GitHub before relying on it.</p>}
      {errors.map((item, index) => <ValidationMessage key={`error-${index}`} issue={item} />)}
      {warnings.map((item, index) => <ValidationMessage key={`warning-${index}`} issue={item} />)}
      {info.map((item, index) => <ValidationMessage key={`info-${index}`} issue={item} />)}
    </section>
  );
}

function ValidationMessage({ issue }: { issue: ValidationIssue }) {
  const title = issue.category === 'syntax'
    ? 'YAML syntax'
    : issue.category === 'configuration'
      ? 'Workflow configuration'
      : 'Recommendation';
  return (
    <div className={`validation-message validation-${issue.severity}`}>
      <strong>{title}{issue.severity === 'error' ? ' error' : issue.severity === 'warning' ? ' warning' : ' info'}</strong>
      {issue.line && <span className="validation-line">Line {issue.line}</span>}
      <span>{issue.message}</span>
    </div>
  );
}

function PipelineGraph({
  workflow,
  simulation,
  selectedJob,
  onSelectJob,
}: {
  workflow: NormalizedWorkflow;
  simulation: SimulationState | null;
  selectedJob: string | undefined;
  onSelectJob: (jobId: string) => void;
}) {
  const levels = getJobLevels(workflow.jobs);
  const edges = workflow.jobs.flatMap((job) => job.needs.map((dependency) => `${dependency} → ${job.id}`));
  return (
    <section className="playground-panel workflow-visualizer" aria-labelledby="visualizer-heading">
      <div className="panel-heading">
        <div><span className="eyebrow">Generated from editor YAML</span><h2 id="visualizer-heading">Workflow structure</h2></div>
      </div>
      <div className="workflow-overview">
        <strong>{workflow.name}</strong>
        <div className="trigger-list" aria-label="Workflow triggers">
          {workflow.triggers.map((trigger) => (
            <span className="workflow-chip" key={trigger.event}>
              {trigger.event}{trigger.branches.length ? ` · ${trigger.branches.join(', ')}` : ''}
            </span>
          ))}
        </div>
      </div>
      <div className="graph-trigger" aria-hidden="true">Workflow trigger ↓</div>
      <div className="pipeline-graph" aria-label="Pipeline jobs grouped by dependency level">
        {levels.map((level, index) => (
          <div className="pipeline-rank" key={`${index}-${level.map((job) => job.id).join('-')}`}>
            <span className="pipeline-rank-label">{index === 0 ? 'Ready together' : `After stage ${index}`}</span>
            <div className="pipeline-rank-jobs">
              {level.map((job) => (
                <WorkflowNode
                  key={job.id}
                  job={job}
                  status={simulation?.jobStatuses[job.id] ?? 'pending'}
                  selected={selectedJob === job.id}
                  onSelect={() => onSelectJob(job.id)}
                />
              ))}
            </div>
          </div>
        ))}
      </div>
      {edges.length > 0 && (
        <div className="pipeline-edges" aria-label="Job dependency connections">
          <strong>Dependency connections</strong>
          {edges.map((edge) => <span key={edge}>{edge}</span>)}
        </div>
      )}
      <p className="graph-note">Jobs in the same stage have no dependency ordering and may run in parallel. The simulator processes them one at a time for readable logs.</p>
    </section>
  );
}

function WorkflowNode({
  job,
  status,
  selected,
  onSelect,
}: {
  job: WorkflowJob;
  status: SimulationStatus;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      className={`workflow-node ${selected ? 'workflow-node-selected' : ''}`}
      aria-pressed={selected}
      onClick={onSelect}
    >
      <strong>{job.name}</strong>
      <span><code>{job.id}</code> · {job.runsOn.join(', ') || 'reusable workflow'}</span>
      <span>{job.steps.length} step{job.steps.length === 1 ? '' : 's'}</span>
      <span>{job.needs.length ? `Needs: ${job.needs.join(', ')}` : 'No dependencies'}</span>
      {job.condition && <span>Condition: <code>{job.condition}</code></span>}
      <span className={`simulation-state simulation-${status}`}>Status: {status}</span>
    </button>
  );
}

function WorkflowDetails({
  workflow,
  selectedJobId,
  selectedStepKey,
  simulation,
  onSelectStep,
}: {
  workflow: NormalizedWorkflow;
  selectedJobId: string | undefined;
  selectedStepKey: string | undefined;
  simulation: SimulationState | null;
  onSelectStep: (job: WorkflowJob, step: WorkflowStep) => void;
}) {
  const job = workflow.jobs.find((item) => item.id === selectedJobId) ?? workflow.jobs[0];
  if (!job) return null;
  const selectedStep = job.steps.find((step) => `${job.id}.${step.id}` === selectedStepKey);
  return (
    <section className="playground-panel workflow-details" aria-labelledby="details-heading">
      <div className="panel-heading">
        <div><span className="eyebrow">Inspect a node</span><h2 id="details-heading">{job.name}</h2></div>
      </div>
      <dl className="detail-list">
        <div><dt>Job ID</dt><dd><code>{job.id}</code></dd></div>
        <div><dt>Runner</dt><dd>{job.runsOn.join(', ') || 'Reusable workflow reference'}</dd></div>
        <div><dt>Dependencies</dt><dd>{job.needs.length ? job.needs.join(', ') : 'None; eligible to start with other independent jobs'}</dd></div>
        <div><dt>Condition</dt><dd>{job.condition ?? 'Default success condition'}</dd></div>
        <div><dt>Environment</dt><dd>{job.environment ?? 'Not specified'}</dd></div>
        <div><dt>Environment variables</dt><dd>{Object.keys(job.env).length ? Object.keys(job.env).join(', ') : 'None declared'}</dd></div>
      </dl>
      <h3>Ordered steps</h3>
      <ol className="workflow-step-list">
        {job.steps.map((step) => (
          <li key={step.id}>
            <button type="button" onClick={() => onSelectStep(job, step)}>
              <strong>{step.name}</strong>
              <span>{step.uses ? `Action: ${step.uses}` : `Command: ${step.run}`}</span>
              <span className={`simulation-state simulation-${simulation?.stepStatuses[`${job.id}.${step.id}`] ?? 'pending'}`}>
                Status: {simulation?.stepStatuses[`${job.id}.${step.id}`] ?? 'pending'}
              </span>
            </button>
          </li>
        ))}
        {!job.steps.length && <li className="detail-empty">This job calls a reusable workflow; its internal steps are not expanded here.</li>}
      </ol>
      {selectedStep && (
        <div className="selected-step-details" aria-live="polite">
          <h3>Step details: {selectedStep.name}</h3>
          <dl className="detail-list">
            <div><dt>Action or command</dt><dd>{selectedStep.uses ?? selectedStep.run}</dd></div>
            <div><dt>Condition</dt><dd>{selectedStep.condition ?? 'Default success condition'}</dd></div>
            <div><dt>Inputs</dt><dd>{Object.entries(selectedStep.with).length
              ? Object.entries(selectedStep.with).map(([key, value]) => `${key}: ${value}`).join('; ')
              : 'None declared'}</dd></div>
            <div><dt>Environment variables</dt><dd>{Object.entries(selectedStep.env).length
              ? Object.entries(selectedStep.env).map(([key, value]) => `${key}: ${value}`).join('; ')
              : 'None declared'}</dd></div>
          </dl>
        </div>
      )}
    </section>
  );
}

function WorkflowExplanation({
  selectedKey,
  onSelect,
}: {
  selectedKey: string;
  onSelect: (key: string) => void;
}) {
  return (
    <section className="playground-panel explanation-panel" aria-labelledby="explanation-heading">
      <div className="panel-heading">
        <div><span className="eyebrow">Learn the syntax</span><h2 id="explanation-heading">Workflow key guide</h2></div>
      </div>
      <div className="explanation-keys" aria-label="Workflow keys">
        {learningKeys.map((key) => (
          <button type="button" className={selectedKey === key ? 'selected' : ''} aria-pressed={selectedKey === key} key={key} onClick={() => onSelect(key)}>
            {key}
          </button>
        ))}
      </div>
      <div className="explanation-copy" aria-live="polite">
        <strong>{selectedKey}</strong>
        <p>{explainWorkflowKey(selectedKey)}</p>
      </div>
    </section>
  );
}

function ExecutionSimulator({
  workflow,
  simulation,
  onRun,
  onPause,
  onResume,
  onRestart,
  onStep,
  playing,
  failStepId,
  onFailStepChange,
}: {
  workflow: NormalizedWorkflow | undefined;
  simulation: SimulationState | null;
  onRun: () => void;
  onPause: () => void;
  onResume: () => void;
  onRestart: () => void;
  onStep: () => void;
  playing: boolean;
  failStepId: string;
  onFailStepChange: (stepId: string) => void;
}) {
  const steps = workflow?.jobs.flatMap((job) => job.steps.map((step) => ({
    id: `${job.id}.${step.id}`,
    label: `${job.name} / ${step.name}`,
  }))) ?? [];
  return (
    <section className="playground-panel simulator-panel" aria-labelledby="simulator-heading">
      <div className="panel-heading">
        <div><span className="eyebrow">Learning simulation</span><h2 id="simulator-heading">Execution simulator</h2></div>
        <span className={`simulation-state simulation-${simulation?.status ?? 'pending'}`}>{simulation?.status ?? 'pending'}</span>
      </div>
      <p>This simulates workflow metadata only. Commands, actions, containers, and deployments are never executed.</p>
      <div className="simulator-controls">
        <button className="button primary" type="button" disabled={!workflow} onClick={onRun}>Run workflow</button>
        <button className="button secondary" type="button" disabled={!playing} onClick={onPause}>Pause</button>
        <button className="button secondary" type="button" disabled={!workflow || playing || simulation?.phase === 'finish'} onClick={onResume}>Resume</button>
        <button className="button secondary" type="button" disabled={!workflow} onClick={onRestart}>Restart</button>
        <button className="button secondary" type="button" disabled={!workflow || simulation?.phase === 'finish'} onClick={onStep}>Step once</button>
      </div>
      <label className="failure-picker">
        <span>Optional: simulate one failing step</span>
        <select value={failStepId} onChange={(event) => onFailStepChange(event.target.value)} disabled={!workflow}>
          <option value="">No simulated failure</option>
          {steps.map((step) => <option value={step.id} key={step.id}>{step.label}</option>)}
        </select>
      </label>
      <p className="simulation-explanation">A failed dependency skips dependent jobs by default. Simple <code>always()</code> and <code>failure()</code> conditions can illustrate exceptions; arbitrary expressions are not evaluated.</p>
      <div className="execution-logs" aria-label="Simulated workflow logs" aria-live="polite">
        <div className="logs-heading"><strong>Simulated logs</strong><span>{simulation?.logs.length ?? 0} events</span></div>
        <pre>{simulation?.logs.length ? simulation.logs.join('\n') : 'Start or step through the workflow to generate logs from its jobs and steps.'}</pre>
      </div>
    </section>
  );
}

export function WorkflowPlayground() {
  const [searchParams] = useSearchParams();
  const requestedTemplate = searchParams.get('template');
  const routeSearch = searchParams.toString();
  const [selectedTemplateId, setSelectedTemplateId] = useState(() => initialTemplateId(routeSearch));
  const [editorValue, setEditorValue] = useState(() => {
    const template = getWorkflowTemplate(initialTemplateId(routeSearch)) ?? workflowTemplates[0];
    if (requestedTemplate && getWorkflowTemplate(requestedTemplate)) return template.yaml;
    return localStorage.getItem(draftKey) ?? template.yaml;
  });
  const [copyStatus, setCopyStatus] = useState('');
  const [validationMessage, setValidationMessage] = useState('');
  const [simulation, setSimulation] = useState<SimulationState | null>(null);
  const [playing, setPlaying] = useState(false);
  const [failStepId, setFailStepId] = useState('');
  const [selectedJobId, setSelectedJobId] = useState<string>();
  const [selectedStepKey, setSelectedStepKey] = useState<string>();
  const [selectedKey, setSelectedKey] = useState('runs-on');
  const analysis = useMemo(() => analyzeWorkflow(editorValue), [editorValue]);
  const selectedTemplate = getWorkflowTemplate(selectedTemplateId) ?? workflowTemplates[0];
  const dirty = editorValue !== selectedTemplate.yaml;

  const replaceWorkflow = (value: string) => {
    setEditorValue(value);
    localStorage.setItem(draftKey, value);
    setSimulation(null);
    setPlaying(false);
    setValidationMessage('');
    setFailStepId('');
    setSelectedJobId(undefined);
    setSelectedStepKey(undefined);
  };

  const chooseTemplate = (id: string) => {
    if (id === selectedTemplateId) return;
    if (dirty && !window.confirm('Replace your unsaved workflow edits with this template?')) return;
    const template = getWorkflowTemplate(id);
    if (!template) return;
    setSelectedTemplateId(id);
    localStorage.setItem(templateKey, id);
    replaceWorkflow(template.yaml);
    setCopyStatus('');
  };

  const resetTemplate = () => {
    if (dirty && !window.confirm('Reset the editor to the selected template? Your edits will be lost.')) return;
    replaceWorkflow(selectedTemplate.yaml);
    setCopyStatus('');
  };

  const copyWorkflow = async () => {
    try {
      await navigator.clipboard.writeText(editorValue);
      setCopyStatus('Workflow YAML copied.');
    } catch {
      setCopyStatus('Copy failed. Select the YAML in the editor and copy it manually.');
    }
  };

  const downloadWorkflow = () => {
    const url = URL.createObjectURL(new Blob([editorValue], { type: 'text/yaml;charset=utf-8' }));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'workflow.yml';
    anchor.click();
    URL.revokeObjectURL(url);
    setCopyStatus('Downloaded workflow.yml.');
  };

  const validateNow = () => {
    const result = analyzeWorkflow(editorValue);
    const syntaxError = result.issues.some((item) => item.category === 'syntax' && item.severity === 'error');
    const configurationErrors = result.issues.filter((item) => item.category === 'configuration' && item.severity === 'error').length;
    setValidationMessage(syntaxError
      ? 'Validation complete: fix the YAML syntax error shown below.'
      : `Validation complete: YAML syntax is valid; ${configurationErrors} workflow configuration error${configurationErrors === 1 ? '' : 's'}.`);
  };

  const startSimulation = () => {
    if (!analysis.workflow) return;
    setSimulation(createSimulation(analysis.workflow));
    setPlaying(true);
  };

  const tickSimulation = () => {
    if (!analysis.workflow) return;
    setSimulation((current) => advanceSimulation(
      analysis.workflow!,
      current ?? createSimulation(analysis.workflow!),
      failStepId,
    ));
  };

  useEffect(() => {
    if (!playing || !simulation || simulation.phase === 'finish' || !analysis.workflow) return;
    const timer = window.setInterval(() => {
      setSimulation((current) => current && analysis.workflow
        ? advanceSimulation(analysis.workflow, current, failStepId)
        : current);
    }, 650);
    return () => window.clearInterval(timer);
  }, [analysis.workflow, failStepId, playing, simulation]);

  useEffect(() => {
    if (simulation?.phase === 'finish') setPlaying(false);
  }, [simulation?.phase]);

  const chooseJob = (job: WorkflowJob) => {
    setSelectedJobId(job.id);
    setSelectedStepKey(undefined);
    setSelectedKey(job.needs.length ? 'needs' : 'jobs');
  };

  const chooseStep = (job: WorkflowJob, step: WorkflowStep) => {
    setSelectedStepKey(`${job.id}.${step.id}`);
    setSelectedKey(step.uses ? 'uses' : step.run ? 'run' : 'steps');
  };

  const workflow = analysis.workflow;
  const [editorTheme, setEditorTheme] = useState<'dark' | 'light'>(() => document.documentElement.classList.contains('dark') ? 'dark' : 'light');

  useEffect(() => {
    const observer = new MutationObserver(() => {
      setEditorTheme(document.documentElement.classList.contains('dark') ? 'dark' : 'light');
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);

  return (
    <main className="content-layout playground-layout">
      <article className="doc-content playground-content">
        <nav className="breadcrumbs" aria-label="Breadcrumb"><Link to="/">Docs</Link><span>/</span><span>Workflow Playground</span></nav>
        <div className="eyebrow">Experiment safely · no workflow execution</div>
        <h1>Workflow Playground</h1>
        <p className="lead">Edit GitHub Actions YAML, inspect its structure, and simulate job flow. Everything stays in this browser; no command or action is run.</p>

        <TemplateSelector selectedId={selectedTemplateId} dirty={dirty} onSelect={chooseTemplate} />

        <section className="playground-panel editor-panel" aria-labelledby="editor-heading">
          <div className="panel-heading">
            <div><span className="eyebrow">Workflow YAML</span><h2 id="editor-heading">Editor</h2></div>
            <span className="editor-filename">.github/workflows/workflow.yml</span>
          </div>
          <div className="editor-toolbar">
            <button className="button secondary" type="button" onClick={resetTemplate}>Reset template</button>
            <button className="button secondary" type="button" onClick={validateNow}>Validate workflow</button>
            <button className="button secondary" type="button" onClick={() => void copyWorkflow()}>Copy YAML</button>
            <button className="button secondary" type="button" onClick={downloadWorkflow}>Download .yml</button>
            <span className="editor-save-status" aria-live="polite">{validationMessage || copyStatus || (dirty ? 'Unsaved edits' : 'Template loaded')}</span>
          </div>
          <div className="yaml-editor" data-testid="workflow-editor">
            <Suspense fallback={<div className="editor-loading" role="status">Loading YAML editor…</div>}>
              <WorkflowEditor value={editorValue} theme={editorTheme} onChange={replaceWorkflow} />
            </Suspense>
          </div>
          <p className="editor-note">Drafts are saved in this browser. The simulator uses parsed metadata only and never runs the text in <code>run</code> or <code>uses</code>.</p>
        </section>

        <WorkflowValidator issues={analysis.issues} />

        {workflow ? (
          <>
            <PipelineGraph workflow={workflow} simulation={simulation} selectedJob={selectedJobId ?? workflow.jobs[0]?.id} onSelectJob={(id) => {
              const job = workflow.jobs.find((item) => item.id === id);
              if (job) chooseJob(job);
            }} />
            <WorkflowDetails workflow={workflow} selectedJobId={selectedJobId} selectedStepKey={selectedStepKey} simulation={simulation} onSelectStep={chooseStep} />
            <WorkflowExplanation selectedKey={selectedKey} onSelect={setSelectedKey} />
            <ExecutionSimulator
              workflow={workflow}
              simulation={simulation}
              playing={playing}
              onRun={startSimulation}
              onPause={() => setPlaying(false)}
              onResume={() => { if (!simulation) setSimulation(createSimulation(workflow)); setPlaying(true); }}
              onRestart={() => { setSimulation(createSimulation(workflow)); setPlaying(false); }}
              onStep={tickSimulation}
              failStepId={failStepId}
              onFailStepChange={setFailStepId}
            />
          </>
        ) : (
          <section className="playground-panel invalid-workflow" role="status">
            <h2>Workflow structure unavailable</h2>
            <p>Fix YAML syntax errors above to restore the visualization and simulator.</p>
          </section>
        )}
      </article>
    </main>
  );
}
