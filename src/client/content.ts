export type KnowledgeQuestion = {
  prompt: string;
  options: string[];
  answer: number;
  explanation: string;
};

export type DocPage = {
  slug: string;
  title: string;
  description: string;
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  section: string;
  order: number;
  body: string;
  question?: KnowledgeQuestion;
};

const page = (
  slug: string,
  title: string,
  description: string,
  level: DocPage['level'],
  section: string,
  order: number,
  body: string,
  question?: KnowledgeQuestion,
): DocPage => ({ slug, title, description, level, section, order, body, question });

export const docs: DocPage[] = [
  page('introduction', 'Introduction to CI/CD', 'Learn how automated feedback makes software changes safer and releases more predictable.', 'Beginner', 'Getting Started', 1, `## Software delivery

Software delivery is the path from an idea or code change to software that people can use. It includes review, testing, packaging, release decisions, deployment, and observing the result. A reliable delivery process is repeatable: the same checks and steps happen whether the change is small or large.

## Three related practices

| Practice | What is automated? | Typical release decision |
| --- | --- | --- |
| Continuous Integration (CI) | Build and test each proposed change frequently | Merge after review and passing checks |
| Continuous Delivery | Keep every verified change ready to release | A person or release policy approves production |
| Continuous Deployment | Release every change that passes all safeguards | The pipeline deploys to production automatically |

CI is the foundation: developers integrate small changes often, and automation catches regressions early. Continuous delivery adds a trustworthy, deployable artifact and a repeatable release path. Continuous deployment goes one step further and automatically promotes qualifying changes to production.

## Why automate?

Imagine an Express API where one developer adds a route while another updates shared middleware. A pull-request workflow can install the locked dependencies, type-check the TypeScript, run endpoint tests, and build the application before the changes merge. A failed test provides quick, specific feedback instead of a production incident days later.

Automation does not replace code review or operational judgment. It makes routine checks consistent, records what ran, and gives reviewers evidence they can reproduce.

## A useful first loop

1. Make one focused change on a branch.
2. Push it and open a pull request.
3. Let CI run checks against the proposed change.
4. Fix failures, request review, then merge.
5. Promote the verified build using the team's release process.

**Common mistake:** calling a workflow “continuous delivery” when it only runs tests. CI validates changes; delivery also keeps a releasable artifact and path available.`),
  page('prerequisites', 'Prerequisites', 'Prepare the Git, GitHub, command-line, JavaScript, and YAML basics used in this curriculum.', 'Beginner', 'Getting Started', 2, `## Skills to bring

- **Git basics:** clone, branch, status, add, commit, push, and pull. You do not need to be an expert in rebasing.
- **GitHub:** access to a repository where you can create branches and pull requests. A personal test repository is a safe place to learn.
- **Command line:** navigate directories, run commands, and read exit codes. On Windows, PowerShell, Windows Terminal, or WSL are all suitable.
- **JavaScript and Node.js:** understand packages, scripts in \`package.json\`, and how a test command runs.
- **YAML:** recognize indentation-based mappings and lists. YAML whitespace is meaningful.

## Tools

Install Git, Node.js 24 LTS (or a version supported by the project), and npm. npm is included with Node.js. Use a code editor such as VS Code and a browser signed into GitHub.

Check your local tools:

\`\`\`bash
git --version
node --version
npm --version
\`\`\`

The lab repository defines an \`npm run verify\` command for repeatable checks. Run it before you begin so you can distinguish setup problems from problems introduced by your changes.

**Tip:** Never put access tokens or passwords in a workflow file, terminal transcript, or committed \`.env\` file. Later lessons explain GitHub secrets and safer credential handling.`),
  page('installation', 'Installation and Environment Setup', 'Install the project, configure Git, and locate GitHub Actions workflow files.', 'Beginner', 'Getting Started', 3, `## Install Git and Node.js

Download Git from [git-scm.com](https://git-scm.com/downloads) and Node.js from [nodejs.org](https://nodejs.org/). Choose an active LTS release compatible with the repository's \`engines\` field. Restart your terminal after installation, then verify the versions with the commands in [Prerequisites](/docs/prerequisites).

Set a commit identity once on your machine:

\`\`\`bash
git config --global user.name "Your Name"
git config --global user.email "you@example.com"
git config --global init.defaultBranch main
\`\`\`

Use the email associated with your GitHub account if you want commits attributed to that account. Do not copy the example identity literally.

## Get the repository

Create a repository on GitHub if you are starting from scratch, or clone the lab:

\`\`\`bash
git clone https://github.com/bahatijacklee/cicd-lab2.git
cd cicd-lab2
npm ci
npm run verify
\`\`\`

\`npm ci\` installs exactly the dependency versions recorded in \`package-lock.json\`, which is appropriate for CI and repeatable local setup. \`npm install\` is useful when intentionally changing dependencies.

## Where workflows live

GitHub Actions discovers YAML workflow files under \`.github/workflows/\` at the repository root. Create that directory if it is not present. Each workflow is a separate \`.yml\` or \`.yaml\` file and is version-controlled like application code.

**Common mistake:** creating a \`workflows\` folder at the project root instead of \`.github/workflows\`. GitHub will not discover files in the wrong location.`),
  page('your-first-workflow', 'Your First Workflow', 'Create a pull-request and push workflow that verifies this TypeScript application.', 'Beginner', 'Getting Started', 4, `## What a workflow does

A workflow is an automated process defined in YAML. GitHub starts it in response to an event, assigns a runner to each job, and executes the job's steps in order. The run page records logs and a pass or failure result.

## Create the file

Add \`.github/workflows/verify.yml\`:

\`\`\`yaml
name: Verify

on:
  push:
    branches: [main]
  pull_request:

permissions:
  contents: read

jobs:
  verify:
    name: Type-check, test, and build
    runs-on: ubuntu-latest
    steps:
      - name: Check out the repository
        uses: actions/checkout@v4
      - name: Set up Node.js
        uses: actions/setup-node@v4
        with:
          node-version: 24
          cache: npm
      - name: Install locked dependencies
        run: npm ci
      - name: Verify the application
        run: npm run verify
\`\`\`

The \`on\` section runs the workflow for pushes to \`main\` and pull requests. \`permissions\` grants the built-in token read-only repository content access. \`runs-on\` selects a hosted Ubuntu runner. Each \`uses\` step invokes a reusable action, and each \`run\` step executes a shell command.

## Commit and inspect a run

Create a feature branch, commit the file, and push it. Open a pull request and select the **Actions** tab or the checks summary. Expand the \`verify\` job to see each step's log. A green check means the workflow completed successfully; a red cross points to the failed step and its logs.

**YAML caution:** YAML 1.1 parsers can treat an unquoted \`on\` key as a boolean. GitHub's workflow parser accepts the syntax above. If you validate the file with a generic YAML tool, check how that tool handles GitHub workflow keys.` ,
    { prompt: 'Which property chooses the machine that executes a job?', options: ['steps', 'runs-on', 'uses', 'permissions'], answer: 1, explanation: '\`runs-on\` assigns a runner label, such as \`ubuntu-latest\`, to the job.' }),
  page('workflow-syntax', 'Workflow Syntax', 'Understand workflow YAML, permissions, contexts, expressions, and conditional execution.', 'Beginner', 'GitHub Actions Fundamentals', 5, `## Workflow structure

A workflow file has a name, one or more triggers, optional permissions and environment variables, and jobs. Jobs contain a runner selection and ordered steps:

\`\`\`yaml
name: Verify
on:
  pull_request:
  push:
    branches: [main]
permissions:
  contents: read
env:
  NODE_ENV: test
jobs:
  checks:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Run project checks
        run: npm run verify
\`\`\`

The \`uses\` key runs an action. The \`run\` key executes a shell command. The \`with\` key provides named inputs to an action. Keep indentation consistent: two spaces per level is common.

## Expressions and contexts

Expressions use \`\${{ ... }}\` and read values from contexts such as \`github\`, \`env\`, \`vars\`, \`secrets\`, and \`needs\`. For example, \`\${{ github.ref }}\` identifies the triggering ref. Use an \`if\` condition to run a step selectively:

\`\`\`yaml
- name: Report pull request checks
  if: github.event_name == 'pull_request'
  run: echo "Validating a proposed change"
\`\`\`

Conditions are evaluated by GitHub before the step runs. Avoid inserting untrusted event text directly into a shell command: an expression substituted into shell source can become command injection. Pass data through environment variables and quote it appropriately.

## Permissions are part of the syntax

Declare the minimum \`permissions\` needed for the workflow. Read-only checks usually need only \`contents: read\`. Grant write access only to a job that must perform that action, and keep it narrowly scoped.

**Common mistakes:** confusing an action input (\`with\`) with a shell command (\`run\`), using tabs for YAML indentation, or assuming steps run in parallel. Steps in one job run sequentially.` ,
    { prompt: 'What does the \`with\` key configure?', options: ['Runner operating system', 'Inputs to an action', 'Workflow trigger', 'Job dependency'], answer: 1, explanation: '\`with\` supplies named inputs to an action invoked with \`uses\`.' }),
  page('events-and-triggers', 'Events and Triggers', 'Choose the GitHub events and filters that should start an automated workflow.', 'Beginner', 'GitHub Actions Fundamentals', 6, `## Common events

- \`push\` runs after commits are pushed.
- \`pull_request\` validates proposed changes and supports required checks.
- \`workflow_dispatch\` adds a manual **Run workflow** button.
- \`schedule\` runs on a UTC cron schedule.
- \`release\` can start release packaging or publication.
- \`workflow_call\` makes a workflow reusable by another workflow.

\`\`\`yaml
name: Verify
on:
  push:
    branches: [main, 'release/**']
    paths:
      - 'src/**'
      - 'test/**'
      - 'package-lock.json'
  pull_request:
    branches: [main]
  workflow_dispatch:
\`\`\`

Branch filters limit which refs trigger a run. Path filters can avoid work for unrelated changes, but use them carefully: a required check that never starts may leave a pull request blocked. Quote glob patterns containing special YAML characters.

## Schedules and releases

Scheduled workflows use POSIX cron and UTC. GitHub may delay scheduled jobs during high load, so do not use them for precise timing. A release trigger is useful for packaging an immutable tagged version.

Multiple event types can be listed under one \`on\` key. A workflow run can inspect \`github.event_name\` when behavior differs by trigger.

**Common mistake:** using \`pull_request_target\` to run untrusted pull-request code with the base repository's privileged token. Prefer \`pull_request\` for normal validation.`),
  page('jobs-and-steps', 'Jobs and Steps', 'Compose workflows from independent jobs, ordered steps, outputs, and dependencies.', 'Beginner', 'GitHub Actions Fundamentals', 7, `## Jobs and dependencies

Jobs run in parallel by default on separate runners. Use \`needs\` to express a dependency and make a later job wait for successful completion:

\`\`\`yaml
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - run: npm ci
      - run: npm test
  build:
    needs: test
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - run: npm ci
      - run: npm run build
\`\`\`

Each runner is isolated, so the build job cannot assume files installed by the test job exist. Use an artifact to pass files between jobs; use job outputs for small text values.

## Steps, conditions, and outputs

Steps within a job run in order and share a workspace. A step can use an action or run a command. Set an environment variable under \`env\` and access it using the runner's shell syntax.

Write a step output to \`$GITHUB_OUTPUT\`, then expose it as a job output if another job needs it. Keep outputs small; artifacts are for files.

A step can use \`if: success()\`, \`failure()\`, or another expression to run conditionally. By default, later steps are skipped after a failure; use \`if: always()\` for cleanup that must run regardless.

**Common mistake:** assuming a \`needs\` dependency shares files. It controls ordering and result dependency, not runner storage.`),
  page('runners', 'Runners', 'Select a GitHub-hosted or self-hosted execution environment safely.', 'Intermediate', 'GitHub Actions Fundamentals', 8, `## GitHub-hosted runners

GitHub-hosted runners are managed, fresh virtual machines. Common labels include \`ubuntu-latest\`, \`windows-latest\`, and \`macos-latest\`. Choose an OS that matches your deployment or test requirements; Ubuntu is usually a cost-effective default for Node.js.

A label such as \`ubuntu-24.04\` pins the OS release more tightly than \`ubuntu-latest\`, while \`latest\` follows GitHub's supported image updates. Hosted images have preinstalled tools, but workflows should explicitly set important runtime versions.

## Self-hosted runners

Self-hosted runners are machines you manage and register to a repository, organization, or enterprise. Labels can target a platform or specialized hardware. They offer network access and customization, but require patching, access control, and cleanup.

Do not run untrusted pull-request code on a persistent self-hosted runner with access to internal systems. Use ephemeral, isolated infrastructure for sensitive environments. Never assume a runner workspace is a secure boundary after executing arbitrary repository code.

**Common mistake:** using self-hosted runners simply to avoid hosted-runner limits without planning isolation, patching, and lifecycle management.`),
  page('actions-and-marketplace', 'Actions and Marketplace', 'Use action inputs and outputs, and evaluate reusable actions safely.', 'Intermediate', 'GitHub Actions Fundamentals', 9, `## What an action is

An action packages reusable workflow behavior. JavaScript actions run with Node.js, composite actions combine steps, and Docker actions package a container. An action can accept inputs and publish outputs described in its metadata.

\`\`\`yaml
- uses: actions/setup-node@v4
  with:
    node-version: 24
    cache: npm
\`\`\`

This step uses the official setup action's inputs to install Node.js and configure npm caching. Consult the action's README for required inputs, outputs, permissions, and supported versions.

## Evaluate before reusing

Prefer maintained actions from trusted publishers. Inspect the repository, release history, permission needs, and how the action handles untrusted input. A Marketplace listing is not a security guarantee.

For high-assurance workflows, pin an action to a full commit SHA and update that pin through review. A mutable tag such as \`@v4\` is easier to maintain but can move; a SHA pin identifies immutable source. Balance security and update practices deliberately.

**Common mistake:** assuming \`uses: owner/action@vN\` is equivalent to reviewing the implementation. Third-party actions execute code in your workflow context.`),
  page('continuous-integration', 'Continuous Integration', 'Build a fast feedback loop with automated tests and quality checks.', 'Beginner', 'CI/CD Concepts', 10, `## What CI provides

Continuous integration encourages small, frequent merges to a shared branch. Each proposed change is checked automatically so integration problems are found while the change is still easy to understand.

For this Express and TypeScript app, a practical CI sequence is \`npm ci\`, type checking, tests, and a production build. A single \`npm run verify\` script keeps local and GitHub checks aligned.

## Test at useful levels

- **Unit tests** isolate a small function or module.
- **Integration tests** exercise boundaries such as an Express route and its middleware.
- **End-to-end tests** drive a running application through user-visible flows.

Run the fastest useful checks early. A health endpoint test is an integration test: it starts the app on an ephemeral port and verifies the actual HTTP response. Add E2E checks for behavior that unit or integration tests cannot cover.

## CI is not just green ticks

Protect the main branch with required checks and review policies. Keep tests deterministic, report failures clearly, and fix flaky checks rather than repeatedly rerunning them.

**Common mistake:** making workflows so slow that developers avoid integrating. Cache dependencies, run independent jobs in parallel, and measure feedback time without weakening meaningful checks.`),
  page('continuous-delivery', 'Continuous Delivery', 'Keep verified software ready for a deliberate, controlled release.', 'Intermediate', 'CI/CD Concepts', 11, `## From CI to delivery

Continuous delivery extends CI by producing a deployable artifact and exercising the route to release. A human or an explicit policy may decide when production receives that artifact.

For a TypeScript application, CI can compile the server and bundle the Vite client. Store the resulting \`dist/\` output as an artifact, and promote that same build to staging and production rather than rebuilding with potentially different dependencies.

## Environments and approvals

Use separate staging and production environments. Staging validates the release in a production-like context. Production can require reviewers, protected secrets, and a change window. Record the artifact identity so operators know exactly what was approved.

**When to use it:** continuous delivery suits teams that want frequent, low-risk releases but retain a human approval or business scheduling step.

**Common mistake:** rebuilding for each environment and assuming both builds are identical. Build once, promote the artifact, and keep environment-specific configuration outside the artifact.`),
  page('continuous-deployment', 'Continuous Deployment', 'Automate production release only after defining strong safeguards and recovery plans.', 'Advanced', 'CI/CD Concepts', 12, `## The final automation step

Continuous deployment automatically releases every change that passes the team's complete validation and policy checks. It is not simply “deploy on every push”: the organization must be able to detect harmful changes and recover quickly.

Before enabling it, establish reliable automated tests, small changes, staged rollout or feature flags, observability, and a tested rollback path. Separate deploy permissions from untrusted pull-request validation and protect production credentials.

## A practical progression

1. Deploy pull-request builds to temporary environments if useful.
2. Deploy merged changes to staging automatically.
3. Add production approval while teams build confidence.
4. Automate promotion for services with adequate safeguards and recovery.

**Operational consideration:** a successful deployment command does not prove that the service is healthy. Verify a meaningful health signal after release and alert on regressions.`),
  page('build-test-release', 'Build, Test, and Release', 'Connect quality checks, build output, versioning, and release promotion.', 'Intermediate', 'CI/CD Concepts', 13, `## A reliable pipeline sequence

1. Install exact dependencies with \`npm ci\`.
2. Run formatting or lint checks, type checks, and automated tests.
3. Build the production output.
4. Store the artifact and associate it with a commit SHA or release tag.
5. Promote that artifact through staging and production.
6. Verify health and retain a rollback option.

Tests can be split by level: unit tests for logic, integration tests for HTTP and persistence boundaries, and end-to-end tests for critical user journeys. Choose the fastest stage that gives useful failure information.

## Versioning and releases

Use tags or release metadata to identify what was published. Release notes should summarize user-visible changes. Keep build metadata traceable to the source commit and dependency lockfile.

Deployment strategies include rolling updates, blue/green, and canary releases. They manage risk differently; the platform and service architecture determine which is practical.

**Common mistake:** treating a successful build as a release. A build creates an artifact; release processes identify and distribute it; deployment runs it in an environment.`),
  page('secrets-and-variables', 'Secrets and Variables', 'Configure values for workflows without leaking credentials into code or logs.', 'Advanced', 'Advanced Workflows', 14, `## Choose the right storage

Repository secrets are available to workflows in a repository. Environment secrets can be restricted by environment protection rules. Organization secrets can be shared with selected repositories. Variables store non-sensitive configuration and can exist at these scopes too.

Reference a secret using \`\${{ secrets.NAME }}\` and a variable using \`\${{ vars.NAME }}\`. Provide values only to the step that needs them:

\`\`\`yaml
jobs:
  deploy:
    environment: staging
    runs-on: ubuntu-latest
    steps:
      - name: Deploy
        env:
          DEPLOY_TOKEN: \${{ secrets.DEPLOY_TOKEN }}
        run: ./scripts/deploy.sh
\`\`\`

The example assumes the repository owns a trusted deployment script. Do not print the token or pass it as a command-line argument that might appear in process listings.

## Safe secret handling

GitHub masks registered secret values in many logs, but masking is not a security boundary. Do not transform, encode, or split secrets and assume masking will still protect them. Avoid exposing secrets to forked pull requests or untrusted code.

**Prefer short-lived credentials:** OIDC federation can exchange a GitHub identity token for a narrowly scoped cloud credential without storing a long-lived cloud key. See the [Workflow Security](/docs/workflow-security) guidance.

**Common mistake:** storing a non-sensitive setting as a secret, or using a secret where a scoped OIDC token would reduce long-term risk.`),
  page('artifacts-and-caching', 'Artifacts and Caching', 'Distinguish reusable dependency caches from files that must move between jobs.', 'Intermediate', 'Advanced Workflows', 15, `## Cache for speed

A cache reuses dependencies or other regeneratable data between runs. The official setup-node action supports npm caching:

\`\`\`yaml
- uses: actions/setup-node@v4
  with:
    node-version: 24
    cache: npm
\`\`\`

The lockfile is used to calculate the cache key. When dependencies change, the key changes and npm fills a new cache. A cache miss must never make the workflow fail; the project should still install from the package registry.

## Artifacts for outputs

Artifacts preserve files produced by a job so another job or a reviewer can retrieve them:

\`\`\`yaml
- name: Upload compiled application
  uses: actions/upload-artifact@v4
  with:
    name: application
    path: dist/
    retention-days: 7
\`\`\`

Use artifacts for build output, test reports, or diagnostic files. Set a retention period appropriate to the purpose, and do not upload credentials or sensitive data.

**Rule of thumb:** a cache is an optimization for data you can recreate; an artifact is an output you intentionally retain or promote. Do not use a cache as a deployment artifact store.`),
  page('matrix-builds', 'Matrix Builds', 'Test supported Node versions and operating systems without duplicating jobs.', 'Intermediate', 'Advanced Workflows', 16, `## Expand a job with a matrix

\`\`\`yaml
jobs:
  test:
    runs-on: \${{ matrix.os }}
    strategy:
      fail-fast: false
      matrix:
        os: [ubuntu-latest, windows-latest]
        node: [22, 24]
        exclude:
          - os: windows-latest
            node: 22
        include:
          - os: ubuntu-latest
            node: 24
            label: primary
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: \${{ matrix.node }}
      - run: npm ci
      - run: npm test
\`\`\`

GitHub creates a job for each combination after exclusions. \`include\` can add values or specialized combinations. With \`fail-fast: false\`, one failure does not cancel the remaining matrix jobs, which can help diagnose cross-platform issues.

Use only versions and operating systems the project intends to support. Large matrices consume runner time and produce noise without increasing confidence.

**Security note:** do not interpolate untrusted matrix values into shell source. Treat values derived from pull-request input as untrusted.`),
  page('reusable-workflows', 'Reusable Workflows', 'Share pipeline policy through typed inputs, declared secrets, outputs, and workflow_call.', 'Advanced', 'Advanced Workflows', 17, `## Define a reusable workflow

Save a called workflow under \`.github/workflows/verify-reusable.yml\`:

\`\`\`yaml
name: Shared verification
on:
  workflow_call:
    inputs:
      node-version:
        required: false
        type: string
        default: '24'
jobs:
  verify:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: \${{ inputs.node-version }}
      - run: npm ci
      - run: npm run verify
\`\`\`

A caller uses the workflow at the job level with \`uses\` and can pass inputs:

\`\`\`yaml
jobs:
  verify:
    uses: ./.github/workflows/verify-reusable.yml
    with:
      node-version: '24'
\`\`\`

Declare required secrets explicitly in \`workflow_call\`; avoid passing every caller secret through \`secrets: inherit\` unless that trust relationship is intended. Reusable workflows can expose outputs for small results.

**When to use:** share stable policy between repositories or remove real duplication. A workflow that is reused by only one caller and changes constantly may be simpler inline.`),
  page('workflow-security', 'Workflow Security', 'Protect tokens, secrets, and deployment boundaries from untrusted workflow input.', 'Advanced', 'Advanced Workflows', 18, `## Least privilege

Set \`permissions\` explicitly. A read-only test job often needs only \`contents: read\`. Grant \`id-token: write\` only to a job using OIDC and grant deployment permissions only to the deployment job. The \`GITHUB_TOKEN\` is automatically scoped to the repository and job permissions, but broad permissions still increase impact.

## Pull requests and forks

Forked pull requests may contain malicious code. Do not expose secrets or write-capable tokens to their build steps. Use the normal \`pull_request\` event for untrusted validation. Treat \`pull_request_target\` as privileged: it runs in the base repository context, so never check out and execute untrusted head code with its token.

## Third-party code and supply chain

Actions run code in your workflow context. Review publishers, source, release practices, and permission needs. For stronger integrity, pin actions to full commit SHAs and update them through reviewed changes. Keep dependencies locked and review automation changes.

## OIDC federation

OIDC lets a job request a short-lived identity token and exchange it with a cloud provider under a trust policy. Restrict the provider trust to the expected repository, branch or protected environment, and audience. Do not grant the workflow broad cloud access.

**Checklist:** minimal token permissions; no secrets on fork code; trusted and pinned actions; shell-safe handling of event data; protected environment for production; short-lived credentials where supported.

**Common mistake:** assuming a hidden secret is safe just because logs mask common exact matches. Avoid sending the secret to untrusted programs in the first place.`),
  page('create-first-workflow', 'Create Your First Workflow', 'A guided exercise for creating and inspecting a push-triggered workflow.', 'Beginner', 'Hands-on Labs', 19, `## Lab: create and inspect a workflow

Follow the complete [Create Your First Workflow lab](/labs/create-first-workflow). You will add a push trigger, checkout, setup Node.js, install dependencies, run the project checks, push a branch, and inspect its run in GitHub Actions.

### What success looks like

The Actions tab shows a completed **Verify** run for your commit. The job includes a successful dependency installation and verification step. If a check fails, use the job log to identify its first actionable error rather than rerunning without a change.`),
  page('automate-tests', 'Automate Tests', 'Run the existing Express endpoint test on pull requests and understand its result.', 'Beginner', 'Hands-on Labs', 20, `## Lab: make tests a required check

Use the [Automate Tests lab](/labs/automate-tests) to add a pull-request trigger and make the existing HTTP health endpoint test a required status check. The app test starts Express on a temporary local port and asserts that \`GET /api/health\` responds with \`{ "status": "ok" }\`.

The workflow should run \`npm ci\` before \`npm run test:backend\`, then run all project tests for the full check. A failed assertion is useful feedback: inspect the expected and actual response before changing code.`),
  page('build-node-app', 'Build a Node.js Application', 'Type-check, test, compile, and upload an identifiable application artifact.', 'Intermediate', 'Hands-on Labs', 21, `## Lab: build a reproducible artifact

The [Build a Node.js Application lab](/labs/build-node-app) walks through a complete Node.js pipeline: install the lockfile, lint if configured, type-check, test, build the Express server and Vite frontend, and upload \`dist/\` with a retention period.

Use the artifact from that run when practicing deployment. Do not rebuild after review if your goal is to prove that the tested output is the deployed output.`),
  page('deploy-application', 'Deploy an Application', 'Practice deployment gates without assuming credentials or a hosting provider.', 'Intermediate', 'Hands-on Labs', 22, `## Lab: add safe deployment gates

In the [Deploy an Application lab](/labs/deploy-application), configure a staging environment, document provider-specific secrets, and gate production with an environment approval. The sample remains provider-neutral until you select a host.

Never commit a deploy token. Verify that staging receives the intended artifact before considering a production approval.`),
  page('troubleshoot-failed-runs', 'Troubleshoot Failed Runs', 'Use the earliest failure and its logs to resolve workflow problems methodically.', 'Beginner', 'Hands-on Labs', 23, `## Lab: diagnose a red run

Work through the [Troubleshoot Failed Runs lab](/labs/troubleshoot-failed-runs) to inspect failed jobs, read logs, recognize YAML and dependency errors, diagnose test failures and permissions, then rerun after fixing the cause.

Start at the first failed step. Later failures may be consequences of the earlier error, not separate root causes.`),
];

export const navigation = [
  { title: 'Getting Started', items: ['introduction', 'prerequisites', 'installation', 'your-first-workflow'] },
  { title: 'GitHub Actions Fundamentals', items: ['workflow-syntax', 'events-and-triggers', 'jobs-and-steps', 'runners', 'actions-and-marketplace'] },
  { title: 'CI/CD Concepts', items: ['continuous-integration', 'continuous-delivery', 'continuous-deployment', 'build-test-release'] },
  { title: 'Advanced Workflows', items: ['secrets-and-variables', 'artifacts-and-caching', 'matrix-builds', 'reusable-workflows', 'workflow-security'] },
  { title: 'Hands-on Labs', items: ['create-first-workflow', 'automate-tests', 'build-node-app', 'deploy-application', 'troubleshoot-failed-runs'] },
];

export const getDoc = (slug: string) => docs.find((doc) => doc.slug === slug);
