import type {
  NormalizedWorkflow,
  SimulationState,
  SimulationStatus,
  WorkflowJob,
} from './types';
import { getJobLevels } from './workflowGraph';

const jobKey = (jobId: string) => jobId;
const stepKey = (jobId: string, stepId: string) => `${jobId}.${stepId}`;

function executionOrder(workflow: NormalizedWorkflow): WorkflowJob[] {
  return getJobLevels(workflow.jobs).flat();
}

export function createSimulation(workflow: NormalizedWorkflow): SimulationState {
  return {
    status: 'pending',
    phase: 'start',
    jobIndex: 0,
    stepIndex: 0,
    jobStatuses: Object.fromEntries(workflow.jobs.map((job) => [jobKey(job.id), 'pending'])),
    stepStatuses: Object.fromEntries(
      workflow.jobs.flatMap((job) => job.steps.map((step) => [stepKey(job.id, step.id), 'pending'])),
    ),
    logs: [],
  };
}

function nextJob(state: SimulationState): SimulationState {
  return { ...state, phase: 'job', jobIndex: state.jobIndex + 1, stepIndex: 0 };
}

function allowsAfterDependencyFailure(condition?: string): boolean {
  return Boolean(condition && /\b(?:always|failure)\(\)/.test(condition));
}

function isExplicitlyFalse(condition?: string): boolean {
  return Boolean(condition && /^\s*false\s*$/.test(condition));
}

export function advanceSimulation(
  workflow: NormalizedWorkflow,
  current: SimulationState,
  failStepId?: string,
): SimulationState {
  if (current.phase === 'finish') return current;
  const jobs = executionOrder(workflow);

  if (current.phase === 'start') {
    return {
      ...current,
      status: 'running',
      phase: 'job',
      logs: [...current.logs, `Starting workflow: ${workflow.name}`],
    };
  }

  if (current.phase === 'job') {
    if (current.jobIndex >= jobs.length) {
      const hasFailure = Object.values(current.jobStatuses).includes('failed');
      const status: SimulationStatus = hasFailure ? 'failed' : 'success';
      return {
        ...current,
        status,
        phase: 'finish',
        logs: [...current.logs, `Workflow ${status}. This was a metadata-only simulation; no commands or actions were executed.`],
      };
    }

    const job = jobs[current.jobIndex];
    const failedDependency = job.needs.some((dependency) => current.jobStatuses[dependency] === 'failed' || current.jobStatuses[dependency] === 'skipped');
    if ((failedDependency && !allowsAfterDependencyFailure(job.condition)) || isExplicitlyFalse(job.condition)) {
      return {
        ...nextJob(current),
        jobStatuses: { ...current.jobStatuses, [job.id]: 'skipped' },
        logs: [...current.logs, `Job ${job.name} skipped${failedDependency ? ' because a dependency did not succeed' : ' because its condition is false'}.`],
      };
    }

    return {
      ...current,
      phase: 'steps',
      stepIndex: 0,
      jobStatuses: { ...current.jobStatuses, [job.id]: 'running' },
      logs: [...current.logs, `Job ${job.name} started on ${job.runsOn.join(', ') || 'a reusable workflow'}.`],
    };
  }

  const job = jobs[current.jobIndex];
  const step = job.steps[current.stepIndex];
  if (!step) {
    const jobFailed = job.steps.some((item) => current.stepStatuses[stepKey(job.id, item.id)] === 'failed' && !item.continueOnError);
    const status: SimulationStatus = jobFailed ? 'failed' : 'success';
    const finished = {
      ...current,
      jobStatuses: { ...current.jobStatuses, [job.id]: status },
      logs: [...current.logs, `Job ${job.name} ${status}.`],
    };
    return { ...nextJob(finished), phase: 'job' };
  }

  const key = stepKey(job.id, step.id);
  const earlierFailure = job.steps
    .slice(0, current.stepIndex)
    .some((item) => current.stepStatuses[stepKey(job.id, item.id)] === 'failed' && !item.continueOnError);
  const conditionRequestsFailure = Boolean(step.condition && /\bfailure\(\)/.test(step.condition));
  const conditionRequestsAlways = Boolean(step.condition && /\balways\(\)/.test(step.condition));
  const skipForCondition = isExplicitlyFalse(step.condition) || (conditionRequestsFailure && !earlierFailure);
  const skipForPriorFailure = earlierFailure && !conditionRequestsFailure && !conditionRequestsAlways;
  if (skipForCondition || skipForPriorFailure) {
    return {
      ...current,
      stepIndex: current.stepIndex + 1,
      stepStatuses: { ...current.stepStatuses, [key]: 'skipped' },
      logs: [...current.logs, `Step ${step.name} skipped${skipForPriorFailure ? ' after an earlier step failed' : ' because its condition was not met'}.`],
    };
  }

  const failed = failStepId === key;
  const status: SimulationStatus = failed ? 'failed' : 'success';
  const detail = step.uses ? `action ${step.uses}` : `command "${(step.run ?? '').replace(/\s+/g, ' ').trim()}"`;
  return {
    ...current,
    stepIndex: current.stepIndex + 1,
    stepStatuses: { ...current.stepStatuses, [key]: status },
    logs: [
      ...current.logs,
      `Step ${step.name}: simulated ${status} (${detail}); nothing was executed.`,
      ...(failed ? [`Job ${job.name} will stop after this failure unless later steps explicitly allow it.`] : []),
    ],
  };
}
