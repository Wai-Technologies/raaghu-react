import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { axe } from 'jest-axe';
import RdsCompAiReviewableDiff, { type RdsAiDiffBlock } from './rds-comp-ai-reviewable-diff';

const BLOCKS: RdsAiDiffBlock[] = [
  { id: 'a', lines: [{ type: 'added', content: 'one' }] },
  { id: 'b', lines: [{ type: 'removed', content: 'two' }] },
];

const button = (name: string) => screen.getByRole('button', { name });

describe('RdsCompAiReviewableDiff', () => {
  it('starts with nothing decided and Apply disabled', () => {
    const { container } = render(<RdsCompAiReviewableDiff fileName="a.ts" blocks={BLOCKS} />);
    expect(container).toHaveTextContent('0 of 2 kept');
    expect(container).toHaveTextContent('2 left to review');
    expect(button('Apply 0')).toBeDisabled();
    expect(screen.getByRole('group', { name: 'Change 1 in a.ts' })).toBeInTheDocument();
  });

  it('records decisions, announces them, keeps focus and applies the kept blocks', () => {
    const onKeep = jest.fn();
    const onDiscard = jest.fn();
    const onApply = jest.fn();
    const { container } = render(
      <RdsCompAiReviewableDiff fileName="a.ts" blocks={BLOCKS} onKeep={onKeep} onDiscard={onDiscard} onApply={onApply} />,
    );
    fireEvent.click(button('Keep Change 1'));
    expect(onKeep).toHaveBeenCalledWith('a');
    expect(screen.getByRole('status')).toHaveTextContent('Change 1 Kept. 1 of 2 kept');
    expect(document.activeElement).toHaveTextContent('Change 1 Kept');
    fireEvent.click(button('Discard Change 2'));
    expect(onDiscard).toHaveBeenCalledWith('b');
    expect(container.querySelector('.rds-comp-ai-reviewable-diff__block--discarded')).toHaveTextContent('two');
    expect(container).toHaveTextContent('All reviewed');
    fireEvent.click(button('Apply 1'));
    expect(onApply).toHaveBeenCalledWith(['a']);
  });

  it('follows a controlled value without taking focus from elsewhere', () => {
    const onKeep = jest.fn();
    const view = (value: Record<string, 'kept'>) => (
      <>
        <input aria-label="other" />
        <RdsCompAiReviewableDiff fileName="a.ts" blocks={BLOCKS} value={value} onKeep={onKeep} />
      </>
    );
    const { rerender } = render(view({}));
    fireEvent.click(button('Keep Change 1'));
    expect(onKeep).toHaveBeenCalledWith('a');
    expect(button('Keep Change 1')).toBeInTheDocument();
    screen.getByRole('textbox').focus();
    rerender(view({ a: 'kept' }));
    expect(screen.getByRole('textbox')).toHaveFocus();
  });

  it('cannot apply without blocks', () => {
    render(<RdsCompAiReviewableDiff fileName="a.ts" blocks={[]} />);
    expect(button('Apply 0')).toBeDisabled();
  });

  it('has no actions when read-only', () => {
    const { container } = render(
      <RdsCompAiReviewableDiff fileName="a.ts" blocks={BLOCKS} value={{ a: 'kept' }} readOnly />,
    );
    expect(container).toHaveTextContent('Kept');
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('forwards root props', () => {
    const { container } = render(<RdsCompAiReviewableDiff fileName="a.ts" blocks={[]} className="extra" id="root" />);
    expect(container.firstChild).toHaveClass('rds-comp-ai-reviewable-diff', 'extra');
    expect(container.firstChild).toHaveAttribute('id', 'root');
  });

  it('has no accessibility violations', async () => {
    const { container } = render(
      <RdsCompAiReviewableDiff fileName="a.ts" blocks={BLOCKS} defaultValue={{ a: 'discarded' }} />,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
