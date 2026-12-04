import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import App from '../../src/client/App';
import { LessonCompletion, KnowledgeCheck } from '../../src/client/LearningInteractions';
import { docs } from '../../src/client/content';

afterEach(() => {
  cleanup();
  localStorage.clear();
});

const renderApp = (route = '/') => render(<MemoryRouter initialEntries={[route]}><App /></MemoryRouter>);

describe('learning and lab journeys', () => {
  it('opens the beginner path, starts a lesson, and navigates to the next lesson', async () => {
    const user = userEvent.setup();
    renderApp();
    await user.click(screen.getByRole('link', { name: 'Learning paths' }));
    await user.click(screen.getAllByRole('link', { name: /view learning path/i })[0]);
    expect(screen.getByRole('heading', { name: 'CI/CD Foundations' })).toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: /start learning/i }));
    expect(screen.getByRole('heading', { name: 'Introduction to CI/CD' })).toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: /next.*prerequisites/i }));
    expect(screen.getByRole('heading', { name: 'Prerequisites' })).toBeInTheDocument();
  });

  it('opens a lab, keeps its solution collapsed until requested, then navigates to the next lab', async () => {
    const user = userEvent.setup();
    renderApp();
    await user.click(screen.getByRole('link', { name: 'Practical labs' }));
    await user.click(screen.getAllByRole('link', { name: 'Create Your First Workflow' })[0]);
    expect(screen.getByRole('heading', { name: 'Create Your First Workflow' })).toBeInTheDocument();
    const summary = screen.getByText('Reveal the reference solution');
    expect(summary.closest('details')).not.toHaveAttribute('open');
    await user.click(summary);
    expect(summary.closest('details')).toHaveAttribute('open');
    await user.click(screen.getByRole('link', { name: /next lab.*automate tests/i }));
    expect(screen.getByRole('heading', { name: 'Automate Tests' })).toBeInTheDocument();
  });

  it('submits a wrong knowledge-check answer, explains it, and supports retry', async () => {
    const user = userEvent.setup();
    const workflow = docs.find((doc) => doc.slug === 'your-first-workflow');
    if (!workflow?.question) throw new Error('Expected the first workflow lesson to have a knowledge check');
    render(<KnowledgeCheck question={workflow.question} />);
    await user.click(screen.getByRole('radio', { name: 'steps' }));
    await user.click(screen.getByRole('button', { name: 'Check answer' }));
    expect(screen.getByRole('status')).toHaveTextContent('Not quite.');
    expect(screen.getByText(/runs-on.*assigns a runner/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    await user.click(screen.getByRole('radio', { name: 'runs-on' }));
    await user.click(screen.getByRole('button', { name: 'Check answer' }));
    expect(screen.getByRole('status')).toHaveTextContent('Correct.');
  });

  it('persists lesson completion and restores it when the component mounts again', async () => {
    const user = userEvent.setup();
    const first = render(<LessonCompletion slug="workflow-syntax" />);
    await user.click(screen.getByRole('button', { name: 'Mark as completed' }));
    expect(screen.getByRole('button', { name: 'Lesson completed' })).toHaveAttribute('aria-pressed', 'true');
    first.unmount();
    render(<LessonCompletion slug="workflow-syntax" />);
    expect(screen.getByRole('button', { name: 'Lesson completed' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('searches and opens a matching result from the expanded curriculum', async () => {
    const user = userEvent.setup();
    renderApp();
    await user.click(screen.getByRole('button', { name: 'Search documentation' }));
    const input = screen.getByRole('textbox', { name: 'Search docs' });
    await user.type(input, 'GITHUB_TOKEN');
    expect(screen.getByText(/GITHUB TOKEN/)).toBeInTheDocument();
    await user.keyboard('{ArrowDown}{Enter}');
    expect(screen.getByRole('heading', { name: 'Workflow Security' })).toBeInTheDocument();
  });
});
