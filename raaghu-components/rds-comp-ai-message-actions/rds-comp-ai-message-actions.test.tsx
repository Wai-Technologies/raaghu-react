import { act, fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { axe } from 'jest-axe';
import RdsCompAiMessageActions from './rds-comp-ai-message-actions';

const button = (name: string) => screen.getByRole('button', { name });
const click = async (name: string) => {
  await act(async () => {
    fireEvent.click(button(name));
  });
};

describe('RdsCompAiMessageActions', () => {
  const writeText = jest.fn();

  beforeEach(() => {
    writeText.mockReset().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });
  });

  afterEach(() => jest.useRealTimers());

  it('copies, shows a check icon and announces it for a short time', async () => {
    jest.useFakeTimers();
    const onCopy = jest.fn();
    render(<RdsCompAiMessageActions copyText="answer" onCopy={onCopy} />);
    await click('Copy');
    expect(writeText).toHaveBeenCalledWith('answer');
    expect(onCopy).toHaveBeenCalled();
    expect(screen.getByRole('status')).toHaveTextContent('Copied');
    expect(screen.getByTestId('CheckIcon')).toBeInTheDocument();
    act(() => jest.advanceTimersByTime(2000));
    expect(screen.queryByTestId('CheckIcon')).not.toBeInTheDocument();
  });

  it('does not report a copy that failed', async () => {
    writeText.mockRejectedValue(new Error('denied'));
    const onCopy = jest.fn();
    render(<RdsCompAiMessageActions copyText="answer" onCopy={onCopy} />);
    await click('Copy');
    expect(onCopy).not.toHaveBeenCalled();
    expect(screen.getByRole('status')).toHaveTextContent('');
  });

  it('keeps one reaction active and clears it on a second press', async () => {
    const onReactionChange = jest.fn();
    render(<RdsCompAiMessageActions onReactionChange={onReactionChange} />);
    await click('Like');
    expect(button('Like')).toHaveAttribute('aria-pressed', 'true');
    await click('Dislike');
    expect(button('Like')).toHaveAttribute('aria-pressed', 'false');
    expect(button('Dislike')).toHaveAttribute('aria-pressed', 'true');
    await click('Dislike');
    expect(button('Dislike')).toHaveAttribute('aria-pressed', 'false');
    expect(onReactionChange.mock.calls).toEqual([['like'], ['dislike'], [null]]);
  });

  it('follows a controlled reaction', async () => {
    render(<RdsCompAiMessageActions reaction="like" />);
    await click('Like');
    expect(button('Like')).toHaveAttribute('aria-pressed', 'true');
  });

  it('ignores presses while regenerating', async () => {
    const onRegenerate = jest.fn();
    const { rerender } = render(<RdsCompAiMessageActions onRegenerate={onRegenerate} />);
    await click('Regenerate');
    rerender(<RdsCompAiMessageActions onRegenerate={onRegenerate} regenerating />);
    await click('Regenerating');
    expect(onRegenerate).toHaveBeenCalledTimes(1);
    expect(button('Regenerating')).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByRole('status')).toHaveTextContent('Regenerating');
  });

  it('opens the menu and runs a custom item', async () => {
    const onClick = jest.fn();
    render(<RdsCompAiMessageActions menuItems={[{ id: 'share', label: 'Share', onClick }]} />);
    await click('More');
    await act(async () => {
      fireEvent.click(screen.getByRole('menuitem', { name: 'Share' }));
    });
    expect(onClick).toHaveBeenCalled();
    expect(button('More')).toHaveAttribute('aria-expanded', 'false');
  });

  it('shows only the chosen actions, and More only with items', () => {
    const { rerender } = render(<RdsCompAiMessageActions actions={['copy']} />);
    expect(screen.getAllByRole('button')).toHaveLength(1);
    rerender(<RdsCompAiMessageActions />);
    expect(screen.queryByRole('button', { name: 'More' })).not.toBeInTheDocument();
  });

  it('forwards root props', () => {
    render(<RdsCompAiMessageActions className="extra" data-testid="root" />);
    expect(screen.getByTestId('root')).toHaveClass('rds-comp-ai-message-actions', 'extra');
  });

  it('has no accessibility violations', async () => {
    const { container } = render(<RdsCompAiMessageActions menuItems={[{ id: 'a', label: 'A' }]} />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
