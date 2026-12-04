export type LearningPath = {
  slug: string;
  title: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  description: string;
  objectives: string[];
  prerequisites: string[];
  estimatedTime: string;
  outcome: string;
  lessons: { title: string; docSlug: string }[];
};

export const learningPaths: LearningPath[] = [
  {
    slug: 'foundations',
    title: 'CI/CD Foundations',
    difficulty: 'Beginner',
    description: 'Understand the delivery feedback loop and create your first GitHub Actions workflow.',
    objectives: ['Explain CI, continuous delivery, and continuous deployment', 'Create and trigger a workflow from a branch', 'Read a workflow run and use its test feedback'],
    prerequisites: ['Basic Git commands', 'A GitHub account and repository', 'Node.js and npm installed'],
    estimatedTime: 'About 3 hours',
    outcome: 'Create a workflow that runs automated checks when code is pushed or a pull request is opened.',
    lessons: [
      { title: 'Introduction to CI/CD', docSlug: 'introduction' },
      { title: 'Understanding GitHub Actions', docSlug: 'events-and-triggers' },
      { title: 'Setting up your environment', docSlug: 'installation' },
      { title: 'Understanding workflow YAML', docSlug: 'workflow-syntax' },
      { title: 'Creating your first workflow', docSlug: 'your-first-workflow' },
      { title: 'Running automated tests', docSlug: 'automate-tests' },
      { title: 'Understanding workflow execution', docSlug: 'jobs-and-steps' },
    ],
  },
  {
    slug: 'automated-pipelines',
    title: 'Building Automated Pipelines',
    difficulty: 'Intermediate',
    description: 'Build practical verification and packaging pipelines for Node.js and TypeScript applications.',
    objectives: ['Separate test, build, and release concerns', 'Use caching and artifacts for the right purpose', 'Coordinate jobs and a staging deployment gate'],
    prerequisites: ['Completed CI/CD Foundations or equivalent', 'Comfort with npm scripts and pull requests'],
    estimatedTime: 'About 5 hours',
    outcome: 'Build a pipeline that validates and packages an application for a controlled deployment.',
    lessons: [
      { title: 'Automating Node.js testing', docSlug: 'automate-tests' },
      { title: 'Building TypeScript applications', docSlug: 'build-node-app' },
      { title: 'Dependency caching', docSlug: 'artifacts-and-caching' },
      { title: 'Uploading build artifacts', docSlug: 'artifacts-and-caching' },
      { title: 'Matrix testing', docSlug: 'matrix-builds' },
      { title: 'Managing workflow dependencies', docSlug: 'jobs-and-steps' },
      { title: 'Deploying to staging', docSlug: 'continuous-delivery' },
      { title: 'Understanding deployment environments', docSlug: 'deploy-application' },
    ],
  },
  {
    slug: 'production-cicd',
    title: 'Production-Ready CI/CD',
    difficulty: 'Advanced',
    description: 'Design secure, reusable release pipelines with protected environments and recovery plans.',
    objectives: ['Apply least privilege to workflow jobs', 'Use reusable workflow contracts and short-lived identity', 'Plan approvals, release strategies, and rollback procedures'],
    prerequisites: ['Experience maintaining CI workflows', 'Understanding of deployment environments and credentials'],
    estimatedTime: 'About 7 hours',
    outcome: 'Design a production-oriented CI/CD architecture with security, test, deployment, and release controls.',
    lessons: [
      { title: 'Reusable workflows', docSlug: 'reusable-workflows' },
      { title: 'Composite actions', docSlug: 'actions-and-marketplace' },
      { title: 'Workflow permissions', docSlug: 'workflow-security' },
      { title: 'Secrets management', docSlug: 'secrets-and-variables' },
      { title: 'OIDC authentication', docSlug: 'workflow-security' },
      { title: 'Deployment approvals', docSlug: 'deploy-application' },
      { title: 'Release automation', docSlug: 'build-test-release' },
      { title: 'Deployment strategies', docSlug: 'continuous-deployment' },
      { title: 'Rollbacks', docSlug: 'continuous-deployment' },
      { title: 'CI/CD security and optimization', docSlug: 'workflow-security' },
    ],
  },
];

export const getLearningPath = (slug: string) => learningPaths.find((path) => path.slug === slug);
