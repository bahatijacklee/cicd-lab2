export type Lab = {
  slug: string;
  title: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  duration: string;
  intro: string;
  objectives: string[];
  prerequisites: string[];
  scenario: string;
  steps: { title: string; body: string }[];
  expected: string;
  checklist: string[];
  mistakes: string[];
  troubleshooting: string[];
  challenge: string;
  solution: string;
};

export const labs: Lab[] = [
  {
    slug: 'create-first-workflow',
    title: 'Create Your First Workflow',
    difficulty: 'Beginner',
    duration: '35–50 minutes',
    intro: 'Create a workflow that runs the project verification commands on pushes to the main branch and pull requests.',
    objectives: ['Create a correctly located YAML workflow', 'Configure an event, runner, job, and ordered steps', 'Push a change and inspect the actual GitHub Actions run'],
    prerequisites: ['Git and Node.js 24 installed', 'A GitHub account', 'The project passes `npm run verify` locally'],
    scenario: 'A teammate merged a change that passed locally but failed after integration. Add repeatable checks before the next change reaches the shared branch.',
    steps: [
      { title: 'Create or select a GitHub repository', body: 'If you do not already have a project repository, create an empty repository on GitHub without initializing extra files, then clone its URL. Keep credentials out of the repository. For the existing lab, use your own fork or a repository where you have push access.' },
      { title: 'Create a branch', body: 'From the repository root, run `git switch -c lab/first-workflow`. Confirm the working tree is clean with `git status`.' },
      { title: 'Create the workflow file', body: 'Create `.github/workflows/verify.yml`. GitHub only discovers workflow YAML stored under this exact directory.' },
      { title: 'Add trigger and least-privilege permission', body: 'Use `push` for `main` and `pull_request` for proposed changes. Set `permissions: contents: read` because this validation job does not need to write repository contents.' },
      { title: 'Define the verification job', body: 'Use `runs-on: ubuntu-latest`, check out the repository, set up Node.js 24 with npm caching, run `npm ci`, then run `npm run verify`. Steps in a job execute in order.' },
      { title: 'Validate the YAML and commands', body: 'Compare the file with the example in [Your First Workflow](/docs/your-first-workflow). Run `npm ci` and `npm run verify` locally before pushing.' },
      { title: 'Commit and push', body: 'Run `git add .github/workflows/verify.yml`, commit with a clear message, then push with `git push -u origin lab/first-workflow`.' },
      { title: 'Inspect the workflow run', body: 'Open the repository on GitHub, select **Actions**, and open the run for your branch. Expand each step and confirm checkout, setup, install, and verification completed.' },
    ],
    expected: 'A green Verify workflow run is attached to the pushed commit. Opening a pull request also starts a run and exposes its result as a check.',
    checklist: ['The workflow is in `.github/workflows/verify.yml`', 'Push and pull-request triggers are configured', 'The workflow grants only read access', 'The run uses Node.js 24 and `npm ci`', 'The `npm run verify` step passes on GitHub'],
    mistakes: ['Creating `workflows/` at the repository root instead of `.github/workflows/`', 'Using tabs or inconsistent YAML indentation', 'Using `npm install` in CI when a lockfile is committed', 'Assuming a successful workflow means the change was automatically merged'],
    troubleshooting: ['If no run appears, confirm the branch was pushed and the file is in the correct directory.', 'If YAML parsing fails, inspect the first reported line and indentation; quote glob strings and values containing YAML punctuation.', 'If `npm ci` fails, ensure `package.json` and `package-lock.json` are synchronized.', 'If tests fail, reproduce the command locally and inspect the first failing assertion.'],
    challenge: 'Add a `workflow_dispatch` trigger so you can run verification manually from GitHub Actions. Keep the same permissions and verification steps.',
    solution: `name: Verify
on:
  push:
    branches: [main]
  pull_request:
  workflow_dispatch:
permissions:
  contents: read
jobs:
  verify:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 24
          cache: npm
      - run: npm ci
      - run: npm run verify`,
  },
  {
    slug: 'automate-tests',
    title: 'Automate Tests',
    difficulty: 'Beginner',
    duration: '30–45 minutes',
    intro: 'Make the existing Express health endpoint integration test part of every pull-request review.',
    objectives: ['Distinguish unit and integration tests', 'Run the project test command in CI', 'Require the successful status check before merging'],
    prerequisites: ['A repository with the Express app and test suite', 'Permission to edit Actions settings or ask a repository administrator'],
    scenario: 'The service exposes `GET /api/health`. Its test starts a real HTTP server on an ephemeral port and checks the JSON response. Ensure every proposed change runs this check.',
    steps: [
      { title: 'Run the test locally', body: 'Run `npm run test:backend`. The test starts and closes its own server, so it does not depend on port 3000 being free.' },
      { title: 'Use a pull-request trigger', body: 'In `.github/workflows/verify.yml`, ensure a `pull_request` event is configured. A push-only workflow cannot provide the expected pre-merge feedback.' },
      { title: 'Install and run tests', body: 'Use `npm ci` before `npm test`. The repository test script runs the Express backend tests and the Vitest frontend suite.' },
      { title: 'Observe a test failure safely', body: 'In a temporary branch, change the expected health response in a local test copy, run the test, and observe the assertion failure. Restore the test before committing. Do not merge an intentionally failing test.' },
      { title: 'Require the check', body: 'After at least one successful run on the default branch, configure branch protection or a ruleset in GitHub and require the workflow job check. Check names depend on the workflow and job names.' },
      { title: 'Review a failed run', body: 'Open the failed check and locate the first failing assertion. A test failure should fail the job and block merging until the cause is fixed.' },
    ],
    expected: 'A pull request reports a failed check when an assertion fails and a successful check after all backend and frontend tests pass.',
    checklist: ['The pull-request event starts the workflow', '`npm ci` runs before tests', 'The existing `/api/health` integration test runs', 'The job fails on a test failure', 'The required status check is configured after identifying its exact GitHub check name'],
    mistakes: ['Requiring a check name before GitHub has reported that check', 'Starting a second server on a fixed port in CI', 'Marking tests as `continue-on-error` to get a green workflow', 'Confusing a unit test with an HTTP integration test'],
    troubleshooting: ['A port conflict usually means a test server was not closed; keep the existing ephemeral-port fixture.', 'A missing package usually means dependencies were not installed or the lockfile was not committed.', 'If required checks never appear, verify the workflow trigger and ensure the workflow has run against the target branch.'],
    challenge: 'Add a separate test job and a build job that uses `needs: test`. Remember that jobs use separate runners and do not share files automatically.',
    solution: `jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 24
      - run: npm ci
      - run: npm test
  build:
    needs: test
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 24
      - run: npm ci
      - run: npm run build`,
  },
  {
    slug: 'build-node-app',
    title: 'Build a Node.js Application',
    difficulty: 'Intermediate',
    duration: '45–60 minutes',
    intro: 'Build the Express TypeScript server and Vite frontend, then preserve the exact output as an artifact.',
    objectives: ['Run TypeScript checks, tests, and a production build', 'Know when a lint command is available', 'Upload and retrieve build output using workflow artifacts'],
    prerequisites: ['A Node.js TypeScript repository with a lockfile', 'A GitHub Actions workflow that already checks out the source'],
    scenario: 'The app contains a TypeScript Express API and a Vite-built React site. Create a repeatable build and make its output inspectable without implying that it has been deployed.',
    steps: [
      { title: 'Inspect the project scripts', body: 'Review `package.json`. This project has `typecheck`, `test`, `build`, and `verify` scripts. It does not currently define a lint script; do not add `npm run lint` until a linter is actually configured.' },
      { title: 'Set up Node and install dependencies', body: 'Use `actions/setup-node@v4` with Node.js 24 and `cache: npm`, then run `npm ci`.' },
      { title: 'Run validation', body: 'Run `npm run typecheck` and `npm test`, or use the existing combined `npm run verify` command. It runs checks before the production build.' },
      { title: 'Build the application', body: 'Run `npm run build`. TypeScript output is emitted to `dist/`; Vite writes the browser bundle into `dist/client/`.' },
      { title: 'Upload output', body: 'After a successful build, use `actions/upload-artifact@v4` with `name: application`, `path: dist/`, and a deliberate retention period such as seven days.' },
      { title: 'Inspect the artifact', body: 'Open the completed Actions run, download the `application` artifact, and inspect that it includes the compiled server and `client/index.html` plus assets.' },
    ],
    expected: 'The run passes validation and retains a downloadable artifact from the exact commit that was checked.',
    checklist: ['Dependencies install using `npm ci`', 'TypeScript and tests execute before the build', 'The project builds the server and frontend', 'The artifact contains `dist/` output', 'Retention is intentional and the artifact contains no secrets'],
    mistakes: ['Adding an imaginary lint command that breaks CI', 'Uploading `node_modules/` instead of production output', 'Uploading secrets or environment files', 'Treating an artifact as a cache or rebuilding it during deployment'],
    troubleshooting: ['If Vite output is missing, inspect `vite.config.ts` and the build log.', 'If TypeScript fails only in CI, compare the Node version and lockfile install.', 'If no artifact is uploaded, confirm the upload step follows the build and its path exists.'],
    challenge: 'Split test and build into separate jobs and upload the artifact only from the build job. Add `needs: test` so failed tests prevent packaging.',
    solution: `- name: Build application
  run: npm run build
- name: Upload compiled output
  uses: actions/upload-artifact@v4
  with:
    name: application
    path: dist/
    retention-days: 7`,
  },
  {
    slug: 'deploy-application',
    title: 'Deploy an Application',
    difficulty: 'Intermediate',
    duration: '45–60 minutes',
    intro: 'Model a safe staging-to-production release path with GitHub environments without requiring a hosting provider or credentials.',
    objectives: ['Separate verification from deployment', 'Understand environment secrets and protection rules', 'Design an approval gate and post-deployment verification'],
    prerequisites: ['A successfully built artifact', 'Permission to configure repository environments for a real deployment', 'Provider documentation when implementing a provider-specific deploy action'],
    scenario: 'A team wants staging to update after verified changes and production to require approval. You will create the safe workflow shape, then choose a provider only if you have one configured.',
    steps: [
      { title: 'Create deployment environments', body: 'In repository **Settings → Environments**, create `staging` and `production`. Add required reviewers or wait timers to production when your plan and policy support them.' },
      { title: 'Keep credentials scoped', body: 'Store a provider token as an environment secret only after choosing a provider. Never put real credentials in YAML, commit history, or test pull-request jobs.' },
      { title: 'Plan the workflow dependency', body: 'Make deployment depend on successful verification. Download the build artifact from the same workflow run so the tested output is the promoted output.' },
      { title: 'Deploy to staging first', body: 'Set `environment: staging` on the staging deployment job. A provider-specific action or command is intentionally omitted: its correct syntax, credentials, and artifact inputs depend on your host.' },
      { title: 'Gate production', body: 'Set `environment: production` on a separate job that depends on staging and verification. Environment protection rules pause the job until authorized reviewers approve it.' },
      { title: 'Verify and recover', body: 'After deployment, call a provider-appropriate health check and inspect logs. Document how to redeploy the previous artifact or roll back the release.' },
    ],
    expected: 'The workflow design cannot reach production before verification, staging, and any configured production approval complete.',
    checklist: ['Verification is a dependency of deployment', 'Staging and production are separate environments', 'Secrets are scoped to the environment/job that requires them', 'Production approval is configured in GitHub settings', 'A health check and rollback approach are documented'],
    mistakes: ['Assuming an environment name automatically creates approval rules', 'Rebuilding instead of promoting the validated artifact', 'Committing provider tokens or exposing them to forked pull requests', 'Copying a deploy action without checking the provider and current documentation'],
    troubleshooting: ['A job waiting for review is expected when environment protection is enabled.', 'A missing environment secret may be caused by a name mismatch or the job not targeting that environment.', 'A failed deployment step requires provider-specific logs; verify the action version, credential scope, and artifact path.'],
    challenge: 'Select a hosting provider you control. Read its current official deployment guidance, then add its deployment action behind the staging environment. Keep the sample provider-neutral until you are ready to configure it.',
    solution: `jobs:
  verify:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 24
      - run: npm ci
      - run: npm run verify
  deploy-staging:
    needs: verify
    runs-on: ubuntu-latest
    environment: staging
    steps:
      - name: Download the verified artifact
        uses: actions/download-artifact@v4
        with:
          name: application
      - name: Deploy with your provider's documented action
        run: echo "Configure a provider-specific deploy step here"`,
  },
  {
    slug: 'troubleshoot-failed-runs',
    title: 'Troubleshoot Failed Runs',
    difficulty: 'Beginner',
    duration: '30–45 minutes',
    intro: 'Read workflow status and logs systematically, find the first actionable error, and rerun after fixing the cause.',
    objectives: ['Distinguish failed, cancelled, skipped, and waiting jobs', 'Recognize common YAML, dependency, test, and permission failures', 'Use reruns responsibly after correcting the cause'],
    prerequisites: ['A repository with at least one Actions workflow', 'Permission to view workflow logs'],
    scenario: 'A pull request has a red check and several later steps are skipped. Diagnose the actual failure instead of changing unrelated configuration.',
    steps: [
      { title: 'Open the failed run', body: 'Go to the repository Actions tab, open the run attached to the commit, and select the failed job.' },
      { title: 'Find the earliest failed step', body: 'Read the first red step and its surrounding log lines. Later skipped steps often reflect the earlier failure; fix the root cause first.' },
      { title: 'Classify the failure', body: 'A workflow syntax error prevents jobs from starting. A dependency error occurs during installation. A test error points to an assertion or runtime. A permission error indicates the token lacks a requested scope or an environment blocks execution.' },
      { title: 'Reproduce locally', body: 'Run the same repository command locally using the same Node major version. Compare environment assumptions, lockfile changes, and working-directory configuration.' },
      { title: 'Fix and rerun', body: 'Commit a focused correction and push it. A new run verifies the new commit. Use **Re-run jobs** only when a transient infrastructure failure is plausible; rerunning does not repair deterministic failures.' },
      { title: 'Check permissions carefully', body: 'Review the workflow `permissions`, event type, fork context, and environment protection. Do not solve a permission error by granting broad write access without understanding why it is required.' },
    ],
    expected: 'You can explain the first failure, make a focused fix, and verify that the new workflow run passes.',
    checklist: ['The earliest failure has been identified', 'The same command has been reproduced locally when possible', 'The fix addresses the cause rather than masking the failure', 'Permissions remain least-privilege', 'A new run confirms the correction'],
    mistakes: ['Reading only the final summary instead of the failed step log', 'Rerunning repeatedly without changing a deterministic failure', 'Adding `continue-on-error` to hide a failure', 'Giving a workflow broad permissions to silence an access error'],
    troubleshooting: ['For YAML errors, inspect indentation, reserved characters, and the reported line.', 'For missing dependencies, verify `npm ci`, lockfile synchronization, and Node compatibility.', 'For test failures, compare expected and actual output and inspect the first stack trace.', 'For access errors, check token permissions, fork restrictions, environment rules, and the action that made the request.'],
    challenge: 'Create a temporary branch with a deliberately incorrect health-test expectation. Confirm the test fails, then restore the assertion, push the fix, and compare the two run logs.',
    solution: `# The expected response from the existing endpoint:
{
  "status": "ok"
}

# Fix a mistaken assertion by restoring the correct expected value,
# then rerun the test and push the focused correction.`,
  },
];

export const getLab = (slug: string) => labs.find((lab) => lab.slug === slug);
