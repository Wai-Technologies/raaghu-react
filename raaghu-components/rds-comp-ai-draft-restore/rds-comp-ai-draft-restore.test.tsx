import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { axe } from 'jest-axe';
import RdsCompAiDraftRestore from './rds-comp-ai-draft-restore';

jest.mock('./rds-comp-ai-draft-restore.scss', () => ({}));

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

  it('uses a polite status region for screen reader announcement', () => {
    render(<RdsCompAiDraftRestore draft="Hello" savedAt="just now" onRestore={jest.fn()} />);
    const banner = screen.getByRole('status');
    expect(banner).toHaveAttribute('aria-live', 'polite');
  });

  it('has no axe accessibility violations', async () => {
    const { container } = render(
      <RdsCompAiDraftRestore draft="Hello" savedAt="2 minutes ago" onRestore={jest.fn()} onDiscard={jest.fn()} />,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});