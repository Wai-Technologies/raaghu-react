import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { axe } from 'jest-axe';
import RdsCompAiDraftRestore from './rds-comp-ai-draft-restore';

describe('RdsCompAiDraftRestore', () => {
  it('renders nothing when draft is empty', () => {
    const { container } = render(<RdsCompAiDraftRestore draft="" savedAt="2 minutes ago" onRestore={jest.fn()} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('renders nothing when draft is whitespace only', () => {
    const { container } = render(<RdsCompAiDraftRestore draft="   " savedAt="now" onRestore={jest.fn()} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('shows draft text and saved-at metadata', () => {
    render(
      <RdsCompAiDraftRestore
        draft="Add a regression test for draft restore"
        savedAt="2 minutes ago"
        onRestore={jest.fn()}
        onDiscard={jest.fn()}
      />,
    );
    expect(screen.getByText('Add a regression test for draft restore')).toBeInTheDocument();
    expect(screen.getByText(/Unsent draft · 2 minutes ago/)).toBeInTheDocument();
  });

  it('calls restore and discard handlers', () => {
    const onRestore = jest.fn();
    const onDiscard = jest.fn();
    render(<RdsCompAiDraftRestore draft="Hello" savedAt="just now" onRestore={onRestore} onDiscard={onDiscard} />);
    fireEvent.click(screen.getByRole('button', { name: 'Restore' }));
    fireEvent.click(screen.getByRole('button', { name: 'Discard the draft' }));
    expect(onRestore).toHaveBeenCalledTimes(1);
    expect(onDiscard).toHaveBeenCalledTimes(1);
  });

  it('omits restore when onRestore is not provided', () => {
    render(<RdsCompAiDraftRestore draft="Hello" savedAt="just now" onDiscard={jest.fn()} />);
    expect(screen.queryByRole('button', { name: 'Restore' })).not.toBeInTheDocument();
  });

  it('omits discard when onDiscard is not provided', () => {
    render(<RdsCompAiDraftRestore draft="Hello" savedAt="just now" onRestore={jest.fn()} />);
    expect(screen.queryByRole('button', { name: 'Discard the draft' })).not.toBeInTheDocument();
  });

  it('fills the status region after it is mounted so the draft is announced', async () => {
    render(<RdsCompAiDraftRestore draft="Hello" savedAt="just now" onRestore={jest.fn()} />);
    const region = screen.getByRole('status');
    expect(region).toBeEmptyDOMElement();
    await waitFor(() => expect(region).toHaveTextContent('Unsent draft · Hello'));
  });

  it('has no axe accessibility violations', async () => {
    const { container } = render(
      <RdsCompAiDraftRestore draft="Hello" savedAt="2 minutes ago" onRestore={jest.fn()} onDiscard={jest.fn()} />,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});