import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Callout } from '../../src/client/EducationalComponents';
import { MarkdownContent, parseMarkdown } from '../../src/client/MarkdownContent';

afterEach(cleanup);

describe('documentation components', () => {
  it('copies the complete code block without adding controls to inline code', async () => {
    const user = userEvent.setup();
    const parsed = parseMarkdown('Run `npm ci` first.\n\n```yaml\nname: Verify\nruns-on: ubuntu-latest\n```');
    const writeText = vi.spyOn(navigator.clipboard, 'writeText');
    render(<MarkdownContent html={parsed.html} />);
    expect(screen.getByText('npm ci', { selector: 'code' })).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /copy yaml code/i })).toHaveLength(1);
    await user.click(screen.getByRole('button', { name: /copy yaml code/i }));
    expect(writeText).toHaveBeenCalledWith('name: Verify\nruns-on: ubuntu-latest\n');
    expect(screen.getByText('Copied!')).toBeInTheDocument();
  });

  it('renders a semantic callout with its variant and message', () => {
    render(<Callout kind="warning" title="Security warning">Do not expose a credential to fork code.</Callout>);
    expect(screen.getByRole('note')).toHaveClass('callout-warning');
    expect(screen.getByText('Security warning')).toBeInTheDocument();
    expect(screen.getByText(/do not expose a credential/i)).toBeInTheDocument();
  });
});
