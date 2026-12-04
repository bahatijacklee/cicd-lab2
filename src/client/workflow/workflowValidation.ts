import type { NormalizedWorkflow, ValidationIssue, WorkflowAnalysis, WorkflowJob } from './types';
import {
  isWorkflowMap,
  parseWorkflowYaml,
  validationIssue,
  workflowKeyLine,
  type WorkflowData,
} from './workflowParser';
import { normalizeWorkflow } from './workflowNormalizer';

const knownWorkflowKeys = new Set([
  'name', 'run-name', 'on', 'permissions', 'env', 'defaults', 'concurrency', 'jobs',
]);
const knownJobKeys = new Set([
  'name', 'permissions', 'needs', 'if', 'concurrency', 'uses', 'with', 'secrets',
  'strategy', 'fail-fast', 'continue-on-error', 'runs-on', 'environment', 'env',
  'defaults', 'timeout-minutes', 'container', 'services', 'outputs', 'steps',
]);
const knownStepKeys = new Set([
  'id', 'if', 'name', 'uses', 'run', 'working-directory', 'shell', 'with', 'env',
  'continue-on-error', 'timeout-minutes',
]);

function findDependencyCycle(jobs: WorkflowJob[]): string | undefined {
  const visited = new Set<string>();
  const visiting = new Set<string>();
  const byId = new Map(jobs.map((job) => [job.id, job]));

  const visit = (id: string): string | undefined => {
    if (visiting.has(id)) return id;
    if (visited.has(id)) return undefined;
    visiting.add(id);
    for (const dependency of byId.get(id)?.needs ?? []) {
      if (!byId.has(dependency)) continue;
      const cycle = visit(dependency);
      if (cycle) return cycle;
    }
    visiting.delete(id);
    visited.add(id);
    return undefined;
  };

  for (const job of jobs) {
    const cycle = visit(job.id);
    if (cycle) return cycle;
  }
  return undefined;
}

function validateConfiguration(
  root: WorkflowData,
  source: string,
): { workflow: NormalizedWorkflow; issues: ValidationIssue[] } {
  const issues: ValidationIssue[] = [];
  const workflow = normalizeWorkflow(root);
  const rawJobs = root.jobs;

  if (!String(root.name ?? '').trim()) {
    issues.push(validationIssue('recommendation', 'warning', 'Add a workflow name to make runs easier to identify.'));
  }
  if (!workflow.triggers.length) {
    issues.push(validationIssue('configuration', 'error', 'Add at least one event under "on".', workflowKeyLine(source, 'on')));
  }
  if (!isWorkflowMap(rawJobs) || !workflow.jobs.length) {
    issues.push(validationIssue('configuration', 'error', 'Define at least one job under "jobs".', workflowKeyLine(source, 'jobs')));
  }

  for (const key of Object.keys(root)) {
    if (!knownWorkflowKeys.has(key)) {
      issues.push(validationIssue('recommendation', 'warning', `Unrecognized workflow key "${key}"; check GitHub Actions documentation.`, workflowKeyLine(source, key)));
    }
  }

  if (root.permissions === undefined) {
    issues.push(validationIssue('recommendation', 'info', 'Consider setting explicit least-privilege workflow permissions.'));
  } else if (
    root.permissions === 'write-all' ||
    (isWorkflowMap(root.permissions) && Object.values(root.permissions).some((permission) => permission === 'write-all'))
  ) {
    issues.push(validationIssue('recommendation', 'warning', 'The workflow grants write-all permissions; narrow permissions to the minimum required.', workflowKeyLine(source, 'permissions')));
  }
  if (
    workflow.triggers.some((trigger) => trigger.event === 'pull_request_target') &&
    (root.permissions === 'write-all' || (isWorkflowMap(root.permissions) && Object.values(root.permissions).some((permission) => permission === 'write')))
  ) {
    issues.push(validationIssue('recommendation', 'warning', 'Review pull_request_target carefully when write permissions are granted; untrusted pull request code must not receive elevated access.', workflowKeyLine(source, 'permissions')));
  }

  const jobIds = new Set(workflow.jobs.map((job) => job.id));
  for (const job of workflow.jobs) {
    const rawJob = isWorkflowMap(rawJobs) ? rawJobs[job.id] : undefined;
    const jobMap = isWorkflowMap(rawJob) ? rawJob : {};
    const jobLine = workflowKeyLine(source, job.id);
    const reusableJob = typeof jobMap.uses === 'string';

    for (const key of Object.keys(jobMap)) {
      if (!knownJobKeys.has(key)) {
        issues.push(validationIssue('recommendation', 'warning', `Unrecognized job key "${key}" in job "${job.id}".`, jobLine));
      }
    }

    if (!reusableJob && !job.runsOn.length) {
      issues.push(validationIssue('configuration', 'error', `Job "${job.id}" needs a non-empty "runs-on" runner.`, jobLine));
    }
    if (!reusableJob && !Array.isArray(jobMap.steps)) {
      issues.push(validationIssue('configuration', 'error', `Job "${job.id}" needs a "steps" list or a reusable workflow "uses" reference.`, jobLine));
    }
    if (reusableJob && Array.isArray(jobMap.steps)) {
      issues.push(validationIssue('configuration', 'error', `Job "${job.id}" cannot define both "uses" and "steps".`, jobLine));
    }

    for (const dependency of job.needs) {
      if (!jobIds.has(dependency)) {
        issues.push(validationIssue('configuration', 'error', `Job "${job.id}" depends on unknown job "${dependency}".`, jobLine));
      }
      if (dependency === job.id) {
        issues.push(validationIssue('configuration', 'error', `Job "${job.id}" cannot depend on itself.`, jobLine));
      }
    }

    if (Array.isArray(jobMap.steps)) {
      jobMap.steps.forEach((rawStep, index) => {
        const stepName = isWorkflowMap(rawStep) ? rawStep.name : undefined;
        const stepLine = workflowKeyLine(source, `name: ${String(stepName ?? '')}`);
        if (!isWorkflowMap(rawStep)) {
          issues.push(validationIssue('configuration', 'error', `Step ${index + 1} in job "${job.id}" must be a mapping.`, jobLine));
          return;
        }
        for (const key of Object.keys(rawStep)) {
          if (!knownStepKeys.has(key)) {
            issues.push(validationIssue('recommendation', 'warning', `Unrecognized step key "${key}" in job "${job.id}".`, stepLine ?? jobLine));
          }
        }
        const hasUses = typeof rawStep.uses === 'string' && rawStep.uses.trim().length > 0;
        const hasRun = typeof rawStep.run === 'string' && rawStep.run.trim().length > 0;
        if (hasUses === hasRun) {
          issues.push(validationIssue(
            'configuration',
            'error',
            `Step ${index + 1} in job "${job.id}" must define exactly one of "uses" or "run".`,
            stepLine ?? jobLine,
          ));
        }
        if (hasUses && typeof rawStep.uses === 'string' && /@v\d+(?:\.\d+)?$/i.test(rawStep.uses)) {
          issues.push(validationIssue('recommendation', 'info', `Action "${rawStep.uses}" uses a movable version tag; consider reviewing and pinning a full commit SHA for high-assurance workflows.`, stepLine ?? jobLine));
        }
        if (rawStep.with !== undefined && !isWorkflowMap(rawStep.with)) {
          issues.push(validationIssue('configuration', 'error', `"with" for step ${index + 1} in job "${job.id}" must be a mapping.`, stepLine ?? jobLine));
        }
      });
    }
  }

  const cycle = findDependencyCycle(workflow.jobs);
  if (cycle) {
    issues.push(validationIssue('configuration', 'error', `Job dependencies contain a cycle involving "${cycle}".`));
  }

  return { workflow, issues };
}

export function analyzeWorkflow(source: string): WorkflowAnalysis {
  const parsed = parseWorkflowYaml(source);
  if (!parsed.value) return { issues: parsed.issues };
  const result = validateConfiguration(parsed.value, source);
  return { workflow: result.workflow, issues: [...parsed.issues, ...result.issues] };
}
