import type { WorkflowJob } from './types';

export function getJobLevels(jobs: WorkflowJob[]): WorkflowJob[][] {
  const remaining = new Set(jobs.map((job) => job.id));
  const completed = new Set<string>();
  const levels: WorkflowJob[][] = [];
  while (remaining.size) {
    const level = jobs.filter((job) =>
      remaining.has(job.id) && job.needs.every((dependency) => completed.has(dependency) || !remaining.has(dependency)),
    );
    if (!level.length) {
      levels.push(jobs.filter((job) => remaining.has(job.id)));
      break;
    }
    levels.push(level);
    level.forEach((job) => {
      remaining.delete(job.id);
      completed.add(job.id);
    });
  }
  return levels;
}
