import type { NormalizedWorkflow, WorkflowJob, WorkflowStep } from './types';
import {
  asWorkflowString,
  asWorkflowStringList,
  asWorkflowStringMap,
  isWorkflowMap,
  type WorkflowData,
} from './workflowParser';

function normalizeTriggers(value: unknown): NormalizedWorkflow['triggers'] {
  if (typeof value === 'string') return [{ event: value, branches: [] }];
  if (Array.isArray(value)) {
    return value.flatMap((item) => typeof item === 'string' ? [{ event: item, branches: [] }] : []);
  }
  if (!isWorkflowMap(value)) return [];
  return Object.entries(value).map(([event, config]) => ({
    event,
    branches: asWorkflowStringList(isWorkflowMap(config) ? config.branches : undefined),
  }));
}

function normalizeStep(step: WorkflowData, jobId: string, index: number): WorkflowStep {
  return {
    id: asWorkflowString(step.id) ?? `${jobId}-step-${index + 1}`,
    name: asWorkflowString(step.name) ?? asWorkflowString(step.uses) ?? asWorkflowString(step.run) ?? `Step ${index + 1}`,
    ...(asWorkflowString(step.uses) ? { uses: asWorkflowString(step.uses) } : {}),
    ...(asWorkflowString(step.run) ? { run: asWorkflowString(step.run) } : {}),
    with: asWorkflowStringMap(step.with),
    env: asWorkflowStringMap(step.env),
    ...(asWorkflowString(step.if) ? { condition: asWorkflowString(step.if) } : {}),
    continueOnError: step['continue-on-error'] === true || step['continue-on-error'] === 'true',
  };
}

function normalizeJob(id: string, value: unknown): WorkflowJob {
  const job = isWorkflowMap(value) ? value : {};
  const rawSteps = Array.isArray(job.steps) ? job.steps : [];
  return {
    id,
    name: asWorkflowString(job.name) ?? id,
    runsOn: asWorkflowStringList(job['runs-on']),
    needs: asWorkflowStringList(job.needs),
    ...(asWorkflowString(job.if) ? { condition: asWorkflowString(job.if) } : {}),
    ...(asWorkflowString(job.environment) ? { environment: asWorkflowString(job.environment) } : {}),
    env: asWorkflowStringMap(job.env),
    steps: rawSteps.flatMap((step, index) => isWorkflowMap(step) ? [normalizeStep(step, id, index)] : []),
  };
}

export function normalizeWorkflow(root: WorkflowData): NormalizedWorkflow {
  const rawTriggers = root.on ?? root.true;
  const rawJobs = root.jobs;
  return {
    name: asWorkflowString(root.name) ?? 'Untitled workflow',
    triggers: normalizeTriggers(rawTriggers),
    jobs: isWorkflowMap(rawJobs)
      ? Object.entries(rawJobs).map(([id, value]) => normalizeJob(id, value))
      : [],
    permissions: asWorkflowStringMap(root.permissions),
    env: asWorkflowStringMap(root.env),
  };
}
