export type ValidationIssue = {
  category: 'syntax' | 'configuration' | 'recommendation';
  severity: 'error' | 'warning' | 'info';
  message: string;
  line?: number;
};

export type WorkflowTrigger = {
  event: string;
  branches: string[];
};

export type WorkflowStep = {
  id: string;
  name: string;
  uses?: string;
  run?: string;
  with: Record<string, string>;
  env: Record<string, string>;
  condition?: string;
  continueOnError: boolean;
};

export type WorkflowJob = {
  id: string;
  name: string;
  runsOn: string[];
  needs: string[];
  condition?: string;
  environment?: string;
  env: Record<string, string>;
  steps: WorkflowStep[];
};

export type NormalizedWorkflow = {
  name: string;
  triggers: WorkflowTrigger[];
  jobs: WorkflowJob[];
  permissions: Record<string, string>;
  env: Record<string, string>;
};

export type WorkflowAnalysis = {
  workflow?: NormalizedWorkflow;
  issues: ValidationIssue[];
};

export type SimulationStatus = 'pending' | 'running' | 'success' | 'failed' | 'skipped';

export type SimulationState = {
  status: SimulationStatus;
  phase: 'start' | 'job' | 'steps' | 'finish';
  jobIndex: number;
  stepIndex: number;
  jobStatuses: Record<string, SimulationStatus>;
  stepStatuses: Record<string, SimulationStatus>;
  logs: string[];
};

export type WorkflowTemplate = {
  id: string;
  name: string;
  description: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  outcome: string;
  yaml: string;
};
