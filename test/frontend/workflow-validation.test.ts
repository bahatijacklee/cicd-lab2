import { describe, expect, it } from 'vitest';
import { workflowTemplates } from '../../src/client/workflow/templates';
import {
  analyzeWorkflow,
} from '../../src/client/workflow/workflowValidation';
import { getJobLevels } from '../../src/client/workflow/workflowGraph';
import { advanceSimulation, createSimulation } from '../../src/client/workflow/workflowSimulation';
import { explainWorkflowKey } from '../../src/client/workflow/workflowExplanations';

describe('workflow YAML analysis', () => {
  it('parses triggers, jobs, runners, steps, dependencies, and expressions', () => {
    const result = analyzeWorkflow(`name: Example
on:
  push:
    branches: [main]
  pull_request:
permissions:
  contents: read
jobs:
  test:
    runs-on: ubuntu-latest
    if: \${{ github.event_name == 'push' }}
    steps:
      - uses: actions/checkout@v4
      - name: Run tests
        run: npm test
  build:
    needs: test
    runs-on: ubuntu-latest
    steps:
      - run: npm run build`);

    expect(result.workflow?.name).toBe('Example');
    expect(result.workflow?.triggers.map((trigger) => trigger.event)).toEqual(['push', 'pull_request']);
    expect(result.workflow?.triggers[0].branches).toEqual(['main']);
    expect(result.workflow?.jobs[0].runsOn).toEqual(['ubuntu-latest']);
    expect(result.workflow?.jobs[0].steps[0].uses).toBe('actions/checkout@v4');
    expect(result.workflow?.jobs[0].condition).toContain('github.event_name');
    expect(result.workflow?.jobs[1].needs).toEqual(['test']);
    expect(result.issues.some((item) => item.severity === 'error')).toBe(false);
  });

  it('separates YAML errors from workflow configuration errors and recommendations', () => {
    const syntax = analyzeWorkflow('name: Broken\njobs:\n  test: [\n');
    expect(syntax.workflow).toBeUndefined();
    expect(syntax.issues.some((item) => item.category === 'syntax' && item.severity === 'error')).toBe(true);

    const config = analyzeWorkflow(`name: Missing runner
on: push
jobs:
  test:
    steps:
      - run: npm test`);
    expect(config.issues.some((item) => item.message.includes('runs-on'))).toBe(true);
    expect(config.issues.some((item) => item.category === 'recommendation' && item.message.includes('permissions'))).toBe(true);
  });

  it('reports invalid steps, missing dependencies, and cycles with line information where available', () => {
    const result = analyzeWorkflow(`name: Invalid
on: push
permissions:
  contents: read
jobs:
  first:
    needs: second
    runs-on: ubuntu-latest
    steps:
      - name: Both
        uses: actions/checkout@v4
        run: echo nope
  second:
    needs: first
    runs-on: ubuntu-latest
    steps:
      - run: npm test`);
    expect(result.issues.some((item) => item.message.includes('exactly one'))).toBe(true);
    expect(result.issues.some((item) => item.message.includes('cycle'))).toBe(true);
    expect(result.issues.some((item) => item.line !== undefined)).toBe(true);
  });

  it('parses matrix settings in the provided matrix template', () => {
    const result = analyzeWorkflow(workflowTemplates.find((item) => item.id === 'matrix')!.yaml);
    expect(result.workflow?.jobs[0].steps).toHaveLength(4);
    expect(result.issues.some((item) => item.severity === 'error')).toBe(false);
  });

  it('accepts all six complete templates while retaining advisory findings', () => {
    for (const template of workflowTemplates) {
      const result = analyzeWorkflow(template.yaml);
      expect(result.workflow?.name, template.name).not.toBe('Untitled workflow');
      expect(result.workflow?.jobs.length, template.name).toBeGreaterThan(0);
      expect(result.issues.filter((item) => item.severity === 'error'), template.name).toEqual([]);
    }
  });

  it('reports empty workflows, unknown dependencies, and unsupported keys without conflating them with YAML syntax', () => {
    const empty = analyzeWorkflow('{}');
    expect(empty.issues.filter((item) => item.category === 'configuration')).toHaveLength(2);
    const unknown = analyzeWorkflow(`name: Example
on: push
jobs:
  test:
    runs-on: ubuntu-latest
    unknown-setting: true
    steps:
      - run: npm test
  build:
    needs: missing-job
    runs-on: ubuntu-latest
    steps:
      - run: npm run build`);
    expect(unknown.issues.some((item) => item.category === 'configuration' && item.message.includes('unknown job'))).toBe(true);
    expect(unknown.issues.some((item) => item.category === 'recommendation' && item.message.includes('Unrecognized job key'))).toBe(true);
    expect(unknown.issues.some((item) => item.category === 'syntax')).toBe(false);
  });
});

describe('workflow graph and safe simulation', () => {
  const analysis = analyzeWorkflow(`name: Pipeline
on: push
permissions:
  contents: read
jobs:
  build:
    needs: test
    runs-on: ubuntu-latest
    steps:
      - name: Build
        run: npm run build
  lint:
    runs-on: ubuntu-latest
    steps:
      - run: npm run lint
  test:
    runs-on: ubuntu-latest
    steps:
      - name: Test
        run: npm test`);
  const workflow = analysis.workflow!;

  it('groups independent jobs in parallel and dependent jobs in later levels', () => {
    expect(getJobLevels(workflow.jobs).map((level) => level.map((job) => job.id))).toEqual([
      ['lint', 'test'],
      ['build'],
    ]);
  });

  it('simulates failure, skips dependent jobs, and never executes command text', () => {
    const testStep = workflow.jobs.find((job) => job.id === 'test')!.steps[0];
    let state = createSimulation(workflow);
    for (let index = 0; index < 30 && state.phase !== 'finish'; index += 1) {
      state = advanceSimulation(workflow, state, `test.${testStep.id}`);
    }

    expect(state.status).toBe('failed');
    expect(state.jobStatuses.test).toBe('failed');
    expect(state.jobStatuses.build).toBe('skipped');
    expect(state.logs.join('\n')).toContain('command "npm test"');
    expect(state.logs.join('\n')).toContain('nothing was executed');
    expect(state.logs.join('\n')).toContain('because a dependency did not succeed');
  });

  it('allows explicitly always() dependent jobs after a failure', () => {
    const conditionalWorkflow = {
      ...workflow,
      jobs: workflow.jobs.map((job) => job.id === 'build' ? { ...job, condition: 'always()' } : job),
    };
    let state = createSimulation(conditionalWorkflow);
    for (let index = 0; index < 30 && state.phase !== 'finish'; index += 1) {
      state = advanceSimulation(conditionalWorkflow, state, 'test.test-step-1');
    }
    expect(state.jobStatuses.build).toBe('success');
  });

  it('provides curated explanations for supported keys', () => {
    expect(explainWorkflowKey('needs')).toContain('successful completion');
    expect(explainWorkflowKey('run')).toContain('never executed');
  });
});
