import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import App from '../../src/client/App';

const renderApp = async (route = '/playground') => {
  const result = render(<MemoryRouter initialEntries={[route]}><App /></MemoryRouter>);
  if (route.startsWith('/playground')) {
    await screen.findByRole('heading', { name: 'Workflow Playground' });
    await screen.findByRole('textbox', { name: 'GitHub Actions workflow YAML' });
  }
  return result;
};

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.restoreAllMocks();
});

describe('Workflow Playground', () => {
  it('is linked from the site navigation and shows all six templates', async () => {
    await renderApp();
    expect(screen.getAllByRole('link', { name: 'Workflow Playground' }).length).toBeGreaterThan(0);
    expect(screen.getByRole('heading', { name: 'Workflow Playground' })).toBeInTheDocument();
    const selector = screen.getByRole('combobox', { name: 'Workflow template' });
    expect(within(selector).getAllByRole('option')).toHaveLength(6);
    expect(screen.getByText(/commands, actions, containers, and deployments are never executed/i)).toBeInTheDocument();
  });

  it('loads the template requested by a documentation link and explains its graph', async () => {
    await renderApp('/playground?template=matrix');
    expect(screen.getByText('Node.js Matrix')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Workflow structure' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /test.*ubuntu-latest.*4 steps/i })).toBeInTheDocument();
    await userEvent.setup().click(screen.getByRole('button', { name: 'matrix', exact: true }));
    expect(screen.getByText(/expands one job into multiple runs/i)).toBeInTheDocument();
  });

  it('initializes a real YAML editor and saves edits as the visualization source', async () => {
    const user = userEvent.setup();
    await renderApp('/playground?template=basic-ci');
    const editor = screen.getByRole('textbox', { name: 'GitHub Actions workflow YAML' });
    expect(editor).toHaveAttribute('contenteditable', 'true');
    await user.click(editor);
    await user.keyboard('{Control>}{End}{/Control}');
    await user.type(editor, '\n# playground edit');
    await waitFor(() => expect(localStorage.getItem('cicd-lab:workflow-playground:draft')).toContain('# playground edit'));
    expect(screen.getByText('Unsaved edits')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Workflow structure' })).toBeInTheDocument();
  });

  it('links relevant lessons to a safe registered template identifier', async () => {
    const user = userEvent.setup();
    await renderApp('/docs/reusable-workflows');
    const link = screen.getByRole('link', { name: /open example/i });
    expect(link).toHaveAttribute('href', '/playground?template=multi-job');
    await user.click(link);
    expect(await screen.findByRole('heading', { name: 'Workflow Playground' })).toBeInTheDocument();
    expect(screen.getByText('Verify and Build')).toBeInTheDocument();
  });

  it('preserves unsaved changes unless template replacement is confirmed', async () => {
    const user = userEvent.setup();
    localStorage.setItem('cicd-lab:workflow-playground:draft', 'name: Edited draft\non: push\njobs: {}');
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    await renderApp();
    const selector = screen.getByRole('combobox', { name: 'Workflow template' });
    await user.selectOptions(selector, 'node-build');
    expect(confirm).toHaveBeenCalled();
    expect(selector).toHaveValue('basic-ci');
    expect(screen.getByText('Unsaved edits', { exact: true })).toBeInTheDocument();

    confirm.mockReturnValue(true);
    await user.selectOptions(selector, 'node-build');
    expect(selector).toHaveValue('node-build');
    expect(screen.getByText('Node.js Verify')).toBeInTheDocument();
  });

  it('copies YAML and reports success accessibly', async () => {
    const user = userEvent.setup();
    const writeText = vi.spyOn(navigator.clipboard, 'writeText');
    await renderApp('/playground?template=basic-ci');
    await user.click(screen.getByRole('button', { name: 'Copy YAML' }));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith(expect.stringContaining('name: Basic CI')));
    expect(await screen.findByText('Workflow YAML copied.')).toBeInTheDocument();
  });

  it('downloads the workflow as a YAML file', async () => {
    const user = userEvent.setup();
    const createObjectURL = vi.fn(() => 'blob:workflow');
    const revokeObjectURL = vi.fn();
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
    const createDescriptor = Object.getOwnPropertyDescriptor(URL, 'createObjectURL');
    const revokeDescriptor = Object.getOwnPropertyDescriptor(URL, 'revokeObjectURL');
    Object.defineProperty(URL, 'createObjectURL', { configurable: true, value: createObjectURL });
    Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, value: revokeObjectURL });
    await renderApp();
    await user.click(screen.getByRole('button', { name: 'Download .yml' }));
    expect(createObjectURL).toHaveBeenCalled();
    expect(click).toHaveBeenCalled();
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:workflow');
    expect(screen.getByText('Downloaded workflow.yml.')).toBeInTheDocument();
    if (createDescriptor) Object.defineProperty(URL, 'createObjectURL', createDescriptor);
    else Reflect.deleteProperty(URL, 'createObjectURL');
    if (revokeDescriptor) Object.defineProperty(URL, 'revokeObjectURL', revokeDescriptor);
    else Reflect.deleteProperty(URL, 'revokeObjectURL');
  });

  it('shows structural feedback for an invalid draft and recovers after reset', async () => {
    const user = userEvent.setup();
    localStorage.setItem('cicd-lab:workflow-playground:draft', 'name: Broken\njobs:\n  test: [\n');
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    await renderApp();
    expect(screen.getByText(/Workflow structure unavailable/i)).toBeInTheDocument();
    expect(document.querySelector('.validation-error')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Reset template' }));
    expect(screen.getByRole('heading', { name: 'Workflow structure' })).toBeInTheDocument();
  });

  it('simulates a failure and allows pausing, resuming, restarting, and stepping', async () => {
    const user = userEvent.setup();
    await renderApp('/playground?template=multi-job');
    await user.selectOptions(screen.getByRole('combobox', { name: 'Optional: simulate one failing step' }), 'test.test-step-3');
    await user.click(screen.getByRole('button', { name: 'Run workflow' }));
    await user.click(screen.getByRole('button', { name: 'Pause' }));
    expect(screen.getByRole('button', { name: 'Pause' })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Resume' }));
    expect(screen.getByRole('button', { name: 'Pause' })).toBeEnabled();
    await user.click(screen.getByRole('button', { name: 'Restart' }));
    expect(screen.getByText('pending')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Step once' }));
    expect(screen.getByText(/Starting workflow: Verify and Build/)).toBeInTheDocument();
    for (let step = 0; step < 25; step += 1) {
      fireEvent.click(screen.getByRole('button', { name: 'Step once' }));
    }
    await waitFor(() => expect(screen.getByText(/because a dependency did not succeed/)).toBeInTheDocument());
  });

  it('adds playground exercises to existing labs without replacing instructions', async () => {
    await renderApp('/labs/deploy-application');
    expect(screen.getByRole('heading', { name: 'Step-by-step instructions' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Interactive playground exercise' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /open deployment in workflow playground/i })).toHaveAttribute('href', '/playground?template=deployment');
  });

  it('shows inputs and command details when a workflow step is selected', async () => {
    const user = userEvent.setup();
    await renderApp('/playground?template=basic-ci');
    await user.click(screen.getByRole('button', { name: /Set up Node.js/ }));
    expect(screen.getByText(/node-version: 24/)).toBeInTheDocument();
    expect(screen.getAllByText(/actions\/setup-node@v4/).length).toBeGreaterThanOrEqual(2);
  });
});
