import { act, fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { axe } from 'jest-axe';
import RdsCompAiRegenerateMenu, { type RdsCompAiRegenerateMenuProps } from './rds-comp-ai-regenerate-menu';

const MODELS = [
  { id: 'a', name: 'Alpha', detail: 'Best quality' },
  { id: 'b', name: 'Beta', detail: 'Fast' },
  { id: 'c', name: 'Gamma', disabled: true },
];

const setup = (props: Partial<RdsCompAiRegenerateMenuProps> = {}) =>
  render(<RdsCompAiRegenerateMenu models={MODELS} {...props} />);

const trigger = () => screen.getByRole('button', { name: 'Regenerate with', hidden: true });

const click = async (element: HTMLElement) => {
  await act(async () => {
    fireEvent.click(element);
  });
};

describe('RdsCompAiRegenerateMenu', () => {
  it('is closed by default with a named trigger', () => {
    setup();
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('lists each model with its detail and marks the current one', async () => {
    setup({ currentModelId: 'b' });
    await click(trigger());
    expect(trigger()).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('menu', { name: 'Regenerate with' })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: /Try again with Alpha.*Best quality/ })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: /Beta.*Fast · Current/ })).toBeInTheDocument();
  });

  it('gives the chosen model back and closes', async () => {
    const onModelSelect = jest.fn();
    const onOpenChange = jest.fn();
    setup({ onModelSelect, onOpenChange });
    await click(trigger());
    await click(screen.getByRole('menuitem', { name: /Beta/ }));
    expect(onModelSelect).toHaveBeenCalledWith(MODELS[1]);
    expect(onOpenChange.mock.calls).toEqual([[true], [false]]);
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');
  });

  it('closes with Escape and returns focus to the trigger', async () => {
    setup();
    trigger().focus();
    await click(trigger());
    await act(async () => {
      fireEvent.keyDown(screen.getByRole('menu'), { key: 'Escape' });
    });
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');
    expect(trigger()).toHaveFocus();
  });

  it('moves between models with the arrow keys', async () => {
    setup();
    await click(trigger());
    const [first, second] = screen.getAllByRole('menuitem');
    act(() => first.focus());
    fireEvent.keyDown(first, { key: 'ArrowDown' });
    expect(second).toHaveFocus();
  });

  it('marks disabled models', async () => {
    setup();
    await click(trigger());
    expect(screen.getByRole('menuitem', { name: /Gamma/ })).toHaveAttribute('aria-disabled', 'true');
  });

  it('can start open or be controlled', () => {
    const { unmount } = setup({ defaultOpen: true });
    expect(screen.getByRole('menu')).toBeInTheDocument();
    unmount();
    setup({ open: true });
    expect(screen.getByRole('menu')).toBeInTheDocument();
  });

  it('forwards root props', () => {
    const { container } = setup({ className: 'extra', id: 'root' });
    expect(container.firstChild).toHaveClass('rds-comp-ai-regenerate-menu', 'extra');
    expect(container.firstChild).toHaveAttribute('id', 'root');
  });

  it('has no accessibility violations when open', async () => {
    setup({ currentModelId: 'a' });
    await click(trigger());
    expect(await axe(screen.getByRole('menu'))).toHaveNoViolations();
  });
});
