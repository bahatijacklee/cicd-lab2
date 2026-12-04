export const workflowExplanations: Record<string, string> = {
  name: 'A human-readable workflow name shown in GitHub Actions run lists.',
  on: 'Declares the GitHub events or manual triggers that start a workflow.',
  push: 'Runs when commits are pushed. Branch and path filters can narrow which pushes start the workflow.',
  pull_request: 'Runs for pull request activity so proposed changes can be checked before merging.',
  workflow_dispatch: 'Enables a manual workflow run from the GitHub Actions interface.',
  jobs: 'A mapping of named jobs. Jobs can run in parallel unless a needs dependency orders them.',
  'runs-on': 'Selects the runner environment for a job, such as ubuntu-latest.',
  steps: 'An ordered list of operations inside one job. Steps share the job runner and run sequentially.',
  uses: 'References a reusable GitHub Action or workflow. This playground describes it but never invokes it.',
  run: 'Declares shell text for a GitHub runner. In this playground it is displayed as metadata and is never executed.',
  with: 'Provides named input values to an action or reusable workflow.',
  env: 'Defines environment variables at workflow, job, or step scope. Secret values remain references in this simulator.',
  secrets: 'References encrypted GitHub secret values. Never place the actual secret value in workflow YAML.',
  permissions: 'Limits the built-in GITHUB_TOKEN capabilities. Grant only the scopes required by the workflow.',
  needs: 'Makes a job wait for the successful completion of one or more other jobs by default.',
  strategy: 'Configures job execution strategies, including matrix expansion.',
  matrix: 'Expands one job into multiple runs using combinations of the declared values.',
  if: 'Adds a GitHub Actions expression condition. The simulator recognizes only simple false and success/failure/always examples.',
};

export function explainWorkflowKey(key: string): string {
  return workflowExplanations[key] ?? 'Select a supported workflow key to read its explanation.';
}
