import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { axe } from 'jest-axe';
import RdsCompAiMessageBranches, { type RdsCompAiMessageBranchesProps } from './rds-comp-ai-message-branches';

const setup = (props: Partial<RdsCompAiMessageBranchesProps> = {}) =>
  render(<RdsCompAiMessageBranches index={1} total={3} onIndexChange={jest.fn()} {...props} />);

const previous = () => screen.getByRole('button', { name: 'Show previous response' });
const next = () => screen.getByRole('button', { name: 'Show next response' });

describe('RdsCompAiMessageBranches', () => {
  it('shows the position and announces it', () => {
    setup();
    expect(screen.getByRole('group', { name: 'Response versions' })).toHaveTextContent('2 / 3');
    expect(screen.getByRole('status')).toHaveTextContent('Response 2 of 3');
  });

  it('asks for the previous and next version', () => {
    const onIndexChange = jest.fn();
    setup({ onIndexChange });
    fireEvent.click(previous());
    fireEvent.click(next());
    expect(onIndexChange.mock.calls).toEqual([[0], [2]]);
  });

  it.each([
    [0, previous, next],
    [2, next, previous],
  ])('disables one button at index %s without removing it from the tab order', (index, off, on) => {
    const onIndexChange = jest.fn();
    setup({ index, onIndexChange });
    expect(off()).toHaveAttribute('aria-disabled', 'true');
    expect(off()).toHaveAttribute('tabindex', '0');
    expect(on()).not.toHaveAttribute('aria-disabled');
    fireEvent.click(off());
    expect(onIndexChange).not.toHaveBeenCalled();
  });

  it('keeps an index outside the range within it', () => {
    setup({ index: 9 });
    expect(screen.getByRole('status')).toHaveTextContent('Response 3 of 3');
  });

  it('is hidden when there is only one version', () => {
    const { container } = setup({ index: 0, total: 1 });
    expect(container).toBeEmptyDOMElement();
  });

  it('forwards root props and takes custom labels', () => {
    setup({ className: 'extra', id: 'root', labels: { group: 'Versions' } });
    const group = screen.getByRole('group', { name: 'Versions' });
    expect(group).toHaveClass('extra');
    expect(group).toHaveAttribute('id', 'root');
  });

  it('has no accessibility violations', async () => {
    const { container } = setup({ index: 0 });
    expect(await axe(container)).toHaveNoViolations();
  });
});
