import type { WorkflowTemplate } from './types';

export const workflowTemplates: WorkflowTemplate[] = [
  {
    id: 'basic-ci',
    name: 'Basic CI Workflow',
    description: 'Run a small Node.js verification job for pushes and pull requests.',
    difficulty: 'Beginner',
    outcome: 'Connect events, a runner, checkout, Node setup, dependency installation, and tests.',
    yaml: `name: Basic CI
on:
  push:
    branches: [main]
  pull_request:
    branches: [main]
permissions:
  contents: read
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout repository
        uses: actions/checkout@v4
      - name: Set up Node.js
        uses: actions/setup-node@v4
        with:
          node-version: 24
      - name: Install dependencies
        run: npm ci
      - name: Run tests
        run: npm test`,
  },
  {
    id: 'node-build',
    name: 'Node.js Build and Test',
    description: 'Run the checks and production build used by this TypeScript project.',
    difficulty: 'Intermediate',
    outcome: 'Model lint, type-check, tests, and build as explicit ordered workflow steps.',
    yaml: `name: Node.js Verify
on:
  push:
    branches: [main]
  pull_request:
permissions:
  contents: read
jobs:
  verify:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout repository
        uses: actions/checkout@v4
      - name: Set up Node.js
        uses: actions/setup-node@v4
        with:
          node-version: 24
          cache: npm
      - name: Install dependencies
        run: npm ci
      - name: Type-check
        run: npm run typecheck
      - name: Run tests
        run: npm test
      - name: Build application
        run: npm run build`,
  },
  {
    id: 'python-ci',
    name: 'Python CI Workflow',
    description: 'Set up Python, install project requirements, and run tests.',
    difficulty: 'Beginner',
    outcome: 'Recognize how language setup and project-specific commands fit into a job.',
    yaml: `name: Python CI
on:
  push:
  pull_request:
permissions:
  contents: read
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout repository
        uses: actions/checkout@v4
      - name: Set up Python
        uses: actions/setup-python@v5
        with:
          python-version: '3.12'
      - name: Install dependencies
        run: python -m pip install -r requirements.txt
      - name: Run tests
        run: python -m pytest`,
  },
  {
    id: 'matrix',
    name: 'Matrix Testing',
    description: 'Repeat one test job across several supported Node.js versions.',
    difficulty: 'Intermediate',
    outcome: 'See how a matrix expands a job and how fail-fast affects sibling runs.',
    yaml: `name: Node.js Matrix
on:
  pull_request:
permissions:
  contents: read
jobs:
  test:
    runs-on: ubuntu-latest
    strategy:
      fail-fast: false
      matrix:
        node-version: [20, 22, 24]
    steps:
      - name: Checkout repository
        uses: actions/checkout@v4
      - name: Set up Node.js
        uses: actions/setup-node@v4
        with:
          node-version: \${{ matrix.node-version }}
      - name: Install dependencies
        run: npm ci
      - name: Run tests
        run: npm test`,
  },
  {
    id: 'multi-job',
    name: 'Multi-Job Workflow',
    description: 'Run lint and tests independently, then build only after both pass.',
    difficulty: 'Intermediate',
    outcome: 'Distinguish parallel jobs from jobs connected by needs dependencies.',
    yaml: `name: Verify and Build
on:
  pull_request:
permissions:
  contents: read
jobs:
  lint:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout repository
        uses: actions/checkout@v4
      - name: Install dependencies
        run: npm ci
      - name: Type-check
        run: npm run typecheck
  test:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout repository
        uses: actions/checkout@v4
      - name: Install dependencies
        run: npm ci
      - name: Run tests
        run: npm test
  build:
    needs: [lint, test]
    runs-on: ubuntu-latest
    steps:
      - name: Checkout repository
        uses: actions/checkout@v4
      - name: Install dependencies
        run: npm ci
      - name: Build application
        run: npm run build`,
  },
  {
    id: 'deployment',
    name: 'Deployment Workflow',
    description: 'Model a protected deployment without running a real deployment.',
    difficulty: 'Advanced',
    outcome: 'Inspect least-privilege permissions, an environment gate, and secret references.',
    yaml: `name: Deploy
on:
  workflow_dispatch:
permissions:
  contents: read
  deployments: write
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout repository
        uses: actions/checkout@v4
      - name: Build application
        run: npm run build
  deploy:
    needs: build
    runs-on: ubuntu-latest
    environment: production
    env:
      DEPLOY_TOKEN: \${{ secrets.DEPLOY_TOKEN }}
    steps:
      - name: Deploy placeholder
        run: echo "Configure a provider-specific deployment action"
      - name: Verify deployment placeholder
        run: echo "Add a provider-specific health check"`,
  },
];

export const getWorkflowTemplate = (id: string | null | undefined) =>
  workflowTemplates.find((template) => template.id === id);
