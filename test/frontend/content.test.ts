import { describe, expect, it } from 'vitest';
import { docs, navigation, getDoc } from '../../src/client/content';
import { labs } from '../../src/client/labs';
import { learningPaths } from '../../src/client/learningPaths';
import { parseMarkdown } from '../../src/client/MarkdownContent';

describe('curriculum content integrity', () => {
  it('has unique, described pages with meaningful content and valid sidebar entries', () => {
    const slugs = docs.map((doc) => doc.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const section of navigation) {
      expect(section.items.length).toBeGreaterThan(0);
      for (const slug of section.items) expect(getDoc(slug), `${section.title}: ${slug}`).toBeDefined();
    }
    for (const doc of docs) {
      expect(doc.title).toBeTruthy();
      expect(doc.description).toBeTruthy();
      expect(doc.section).toBeTruthy();
      expect(doc.order).toBeGreaterThan(0);
      expect(doc.body.split(/\s+/).length, doc.slug).toBeGreaterThan(45);
    }
  });

  it('links every learning-path lesson to an existing page and includes all three levels', () => {
    expect(learningPaths.map((path) => path.difficulty)).toEqual(['Beginner', 'Intermediate', 'Advanced']);
    expect(new Set(learningPaths.map((path) => path.slug)).size).toBe(learningPaths.length);
    for (const path of learningPaths) {
      expect(path.objectives.length).toBeGreaterThan(0);
      expect(path.prerequisites.length).toBeGreaterThan(0);
      expect(path.outcome.length).toBeGreaterThan(20);
      expect(path.lessons.length).toBeGreaterThan(5);
      for (const lesson of path.lessons) expect(getDoc(lesson.docSlug), `${path.slug}: ${lesson.docSlug}`).toBeDefined();
    }
  });

  it('provides all required sections for exactly five practical labs', () => {
    expect(labs).toHaveLength(5);
    expect(new Set(labs.map((lab) => lab.slug)).size).toBe(labs.length);
    for (const lab of labs) {
      expect(lab.intro).toBeTruthy();
      expect(lab.objectives.length).toBeGreaterThan(0);
      expect(lab.prerequisites.length).toBeGreaterThan(0);
      expect(lab.scenario).toBeTruthy();
      expect(lab.steps.length).toBeGreaterThan(3);
      expect(lab.expected).toBeTruthy();
      expect(lab.checklist.length).toBeGreaterThan(0);
      expect(lab.mistakes.length).toBeGreaterThan(0);
      expect(lab.troubleshooting.length).toBeGreaterThan(0);
      expect(lab.challenge).toBeTruthy();
      expect(lab.solution).toBeTruthy();
    }
  });

  it('generates unique heading ids and matching in-page targets', () => {
    const parsed = parseMarkdown('## Repeat\n\n## Repeat\n\n### Detail\n\n#### Fine detail');
    expect(parsed.headings.map((heading) => heading.id)).toEqual(['repeat', 'repeat-1', 'detail', 'fine-detail']);
    for (const heading of parsed.headings) expect(parsed.html).toContain(`id="${heading.id}"`);
  });

  it('renders GFM tables, task lists, blockquotes, inline code, and fenced code distinctly', () => {
    const parsed = parseMarkdown(`| key | value |\n| --- | --- |\n| \`runs-on\` | ubuntu |\n\n- [x] done\n\n> A useful note\n\n\`\`\`yaml title=".github/workflows/verify.yml"\nruns-on: ubuntu-latest\n\`\`\``);
    expect(parsed.html).toContain('<table>');
    expect(parsed.html).toContain('type="checkbox"');
    expect(parsed.html).toContain('markdown-quote');
    expect(parsed.html).toContain('<code>runs-on</code>');
    expect(parsed.html).toContain('data-copy-code');
    expect(parsed.html).toContain('.github/workflows/verify.yml');
    expect(parsed.html).toContain('token-key');
    expect(parsed.html).not.toContain('data-copy-code</code>');
  });
});
